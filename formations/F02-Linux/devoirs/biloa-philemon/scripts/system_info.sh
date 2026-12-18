#!/usr/bin/env bash
set -euo pipefail
echo "================================================"
echo "INFORMATION SYSTEME"
echo "==========================================="
echo ""
echo "Date et heure:"
date
echo ""
echo "Utilisateur actuel:"
whoami
echo""
echo "repertoire courant:"
pwd
echo ""
echo ""
echo "version du noyau linux:"
uname -r
echo""
echo "espace disque"
df -h
echo ""
echo "======================="
echo "FIN DU RAPPORT"
echo "====================="
