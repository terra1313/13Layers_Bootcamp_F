param(
  [string]$Url = "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.10.0/apache-maven-3.10.0-bin.zip",
  [string]$Out = "$env:TEMP\apache-maven-3.10.0-bin.zip",
  [long]$Total = 10102082
)
$log = "$Out.log"
while ($true) {
  $len = 0
  if (Test-Path $Out) { $len = (Get-Item $Out).Length }
  if ($len -ge $Total) { break }
  $stamp = Get-Date -Format "HH:mm:ss"
  "$stamp size=$len/$Total" | Out-File -Append -Encoding utf8 $log
  & curl.exe -sS --ssl-no-revoke -L -C - --connect-timeout 20 --max-time 300 -o $Out $Url 2>&1 | Out-File -Append -Encoding utf8 $log
  Start-Sleep -Seconds 2
}
$stamp = Get-Date -Format "HH:mm:ss"
"$stamp DONE size=$((Get-Item $Out).Length)" | Out-File -Append -Encoding utf8 $log
