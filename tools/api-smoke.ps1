$ErrorActionPreference = 'Stop'
$base = 'http://localhost:8080/api'
$ok = 0
$fail = 0

function Call($method, $path, $body, $token) {
    $params = @{ Uri = "$base$path"; Method = $method; TimeoutSec = 40; ContentType = 'application/json' }
    if ($token) { $params.Headers = @{ Authorization = "Bearer $token" } }
    if ($null -ne $body) { $params.Body = ($body | ConvertTo-Json -Depth 10 -Compress) }
    Invoke-RestMethod @params
}

function Check($label, $condition, $detail) {
    if ($condition) {
        $script:ok++
        Write-Output ("OK   {0} {1}" -f $label, $detail)
    } else {
        $script:fail++
        Write-Output ("FAIL {0} {1}" -f $label, $detail)
    }
}

# 1. Login (code insensible a la casse)
$login = Call 'Post' '/auth/login' @{ tenantCode = 'FORAGE-SAHEL'; username = 'sahel'; password = 'Sahel@123' } $null
$token = $login.token
Check 'login' ($login.user.role -eq 'TENANT_ADMIN' -and $login.tenant.code -eq 'forage-sahel') ("role=" + $login.user.role + " tenant=" + $login.tenant.code)

# 2. Settings
$s = Call 'Get' '/settings' $null $token
Check 'settings' ($s.unitPrice -gt 0 -and $s.paymentDelayDays -gt 0) ("unit=" + $s.unitPrice + " delay=" + $s.paymentDelayDays + " penalty=" + $s.penaltyRate + "%/" + $s.penaltyPeriodDays + "d " + $s.currency)

# 3. Meter
$meter = Call 'Post' '/meters' @{
    serialNumber = 'TST-CPT-001'; type = 'Volumetrique'; diameterMm = 20
    installationDate = '2026-11-01'; status = 'ACTIVE'
} $token
Check 'meter create' ($null -ne $meter.id) ("serial=" + $meter.serialNumber)
$meter = Call 'Put' ("/meters/" + $meter.id) @{
    serialNumber = 'TST-CPT-001'; type = 'Volumetrique'; diameterMm = 25
    installationDate = '2026-11-01'; status = 'ACTIVE'
} $token
Check 'meter update' ($meter.diameterMm -eq 25) ("diameter=" + $meter.diameterMm)
$meter = Call 'Post' ("/meters/" + $meter.id + '/maintenance') @{ date = '2026-11-05'; note = 'Test maintenance' } $token
Check 'meter maintenance' ($meter.lastMaintenanceDate -eq '2026-11-05' -and $meter.nextMaintenanceDate -eq '2027-05-05') ("last=" + $meter.lastMaintenanceDate + " next=" + $meter.nextMaintenanceDate)

# 4. Consumer
$created = Call 'Post' '/consumers' @{
    code = 'TST-0001'; firstName = 'Test'; lastName = 'Automate'; phone = '+221770000000'
    email = 'test.automate@example.com'; address = 'Rue du Test'; district = 'Plateau'
    connectionDate = '2026-11-01'; meterId = $meter.id; status = 'ACTIVE'; notes = 'Cree par le test API'
} $token
$consumer = $created.consumer
Check 'consumer create' ($consumer.code -eq 'TST-0001' -and $consumer.meterSerialNumber -eq 'TST-CPT-001') ("code=" + $consumer.code + " meter=" + $consumer.meterSerialNumber)

# Un compteur ne peut pas etre attribue deux fois
try {
    Call 'Post' '/consumers' @{
        code = 'TST-0002'; firstName = 'Doublon'; lastName = 'Compteur'; connectionDate = '2026-11-01'
        meterId = $meter.id; status = 'ACTIVE'
    } $token | Out-Null
    Check 'meter double assignment blocked' $false 'aucune erreur'
} catch {
    Check 'meter double assignment blocked' ($_.Exception.Response.StatusCode.value__ -eq 409) ("http=" + $_.Exception.Response.StatusCode.value__)
}

$updated = Call 'Put' ("/consumers/" + $consumer.id) @{
    code = 'TST-0001'; firstName = 'Test'; lastName = 'Automate'; phone = '+221770000001'
    email = 'test.automate@example.com'; address = 'Rue du Test'; district = 'Plateau'
    connectionDate = '2026-11-01'; meterId = $meter.id; status = 'ACTIVE'; notes = 'Modifie par le test API'
} $token
$consumer = $updated.consumer
Check 'consumer update' ($consumer.phone -eq '+221770000001') ("phone=" + $consumer.phone)
$consumer = (Call 'Post' ("/consumers/" + $consumer.id + '/block') @{} $token).consumer
Check 'consumer block' ($consumer.status -eq 'BLOCKED') ("status=" + $consumer.status)
$consumer = (Call 'Post' ("/consumers/" + $consumer.id + '/unblock') @{} $token).consumer
Check 'consumer unblock' ($consumer.status -eq 'ACTIVE') ("status=" + $consumer.status)

# 5. Reading
$reading = Call 'Post' '/readings' @{
    meterId = $meter.id; consumerId = $consumer.id
    previousIndex = 0; currentIndex = 42
    periodStart = '2026-10-01'; periodEnd = '2026-10-31'; readingDate = '2026-10-31'; notes = 'Test relevé'
} $token
Check 'reading create' ($reading.consumption -eq 42) ("consumption=" + $reading.consumption)
$reading = Call 'Put' ("/readings/" + $reading.id) @{
    meterId = $meter.id; consumerId = $consumer.id
    previousIndex = 0; currentIndex = 45
    periodStart = '2026-10-01'; periodEnd = '2026-10-31'; readingDate = '2026-10-31'; notes = 'Test relevé corrigé'
} $token
Check 'reading update' ($reading.consumption -eq 45) ("consumption=" + $reading.consumption)

# 6. Invoice
$invoice = Call 'Post' '/invoices' @{
    consumerId = $consumer.id; readingId = $reading.id
    issueDate = '2026-11-13'; dueDate = '2026-11-28'
    notes = 'Facture de test'
} $token
Check 'invoice create' ($invoice.status -eq 'DRAFT' -and $invoice.consumption -eq 45 -and $null -eq $invoice.number) ("status=" + $invoice.status + " total=" + $invoice.totalAmount + " number=" + $invoice.number)
$invoiceDetail = Call 'Get' ("/invoices/" + $invoice.id) $null $token
Check 'invoice detail' ($invoiceDetail.lines.Count -ge 2) ("lines=" + $invoiceDetail.lines.Count)
$invoice = Call 'Post' ("/invoices/" + $invoice.id + '/issue') @{} $token
Check 'invoice issue' ($invoice.status -eq 'PENDING_PAYMENT' -and $invoice.number) ("status=" + $invoice.status + " number=" + $invoice.number)

# 7. Invoice PDF
$pdfPath = Join-Path $env:TEMP 'test-invoice.pdf'
Invoke-WebRequest -Uri "$base/invoices/$($invoice.id)/pdf" -Headers @{ Authorization = "Bearer $token" } -OutFile $pdfPath -TimeoutSec 40
$pdfSize = (Get-Item $pdfPath).Length
Check 'invoice pdf' ($pdfSize -gt 2000) ("size=" + $pdfSize + " -> " + $pdfPath)

# 8. Payment
$payment = Call 'Post' '/payments' @{
    invoiceId = $invoice.id; amount = $invoice.balance; paymentDate = '2026-11-13'
    method = 'CASH'; reference = 'TEST-001'; notes = 'Paiement de test'
} $token
Check 'payment create' ($payment.receiptNumber -and $payment.amount -eq $invoice.balance) ("receipt=" + $payment.receiptNumber + " amount=" + $payment.amount)
$receiptPath = Join-Path $env:TEMP 'test-receipt.pdf'
Invoke-WebRequest -Uri "$base/payments/$($payment.id)/receipt" -Headers @{ Authorization = "Bearer $token" } -OutFile $receiptPath -TimeoutSec 40
$receiptSize = (Get-Item $receiptPath).Length
Check 'receipt pdf' ($receiptSize -gt 1000) ("size=" + $receiptSize + " -> " + $receiptPath)
$invoice = Call 'Get' ("/invoices/" + $invoice.id) $null $token
Check 'invoice paid' ($invoice.status -eq 'PAID' -and $invoice.balance -eq 0) ("status=" + $invoice.status + " balance=" + $invoice.balance)

# 9. Reports
$dash = Call 'Get' '/reports/dashboard' $null $token
Check 'dashboard' ($dash.totalConsumers -ge 5 -and $dash.monthlyTrend.Count -gt 0) ("clients=" + $dash.totalConsumers + " trend=" + $dash.monthlyTrend.Count + " taux=" + $dash.collectionRate)
$monthly = Call 'Get' '/reports/monthly-consumption?year=2026&month=10' $null $token
Check 'monthly consumption' ($monthly.Count -ge 1) ("rows=" + $monthly.Count)
$global = Call 'Get' '/reports/consumption-by-client?from=2026-01-01&to=2026-12-31' $null $token
Check 'consumption by client' ($global.consumerCount -ge 1) ("clients=" + $global.consumerCount + " conso=" + $global.totalConsumption + " facture=" + $global.totalBilled)
$monthlyPdfPath = Join-Path $env:TEMP 'test-monthly-report.pdf'
Invoke-WebRequest -Uri "$base/reports/monthly-consumption/pdf?year=2026&month=10" -Headers @{ Authorization = "Bearer $token" } -OutFile $monthlyPdfPath -TimeoutSec 40
$monthlyPdfSize = (Get-Item $monthlyPdfPath).Length
Check 'monthly report pdf' ($monthlyPdfSize -gt 1500) ("size=" + $monthlyPdfSize + " -> " + $monthlyPdfPath)

# 10. Lists and filters
$page = Call 'Get' '/consumers?search=Automate&size=10' $null $token
Check 'consumer search' ($page.totalElements -eq 1) ("hits=" + $page.totalElements)
$invoicesPage = Call 'Get' '/invoices?status=PAID&size=10' $null $token
Check 'invoice filter status' ($invoicesPage.totalElements -ge 1) ("paid=" + $invoicesPage.totalElements)
$users = Call 'Get' '/users' $null $token
Check 'users list' ($users.Count -ge 1) ("users=" + $users.Count)

# 11. Nettoyage
Call 'Delete' ("/payments/" + $payment.id) $null $token | Out-Null
$invoice = Call 'Get' ("/invoices/" + $invoice.id) $null $token
Call 'Post' ("/invoices/" + $invoice.id + '/cancel') @{ reason = 'Nettoyage test' } $token | Out-Null
Call 'Delete' ("/invoices/" + $invoice.id) $null $token | Out-Null
Call 'Delete' ("/readings/" + $reading.id) $null $token | Out-Null
Call 'Delete' ("/consumers/" + $consumer.id) $null $token | Out-Null
Call 'Delete' ("/meters/" + $meter.id) $null $token | Out-Null
Write-Output 'Nettoyage effectue.'

Write-Output ("RESULTAT: {0} OK, {1} echec(s)" -f $ok, $fail)
