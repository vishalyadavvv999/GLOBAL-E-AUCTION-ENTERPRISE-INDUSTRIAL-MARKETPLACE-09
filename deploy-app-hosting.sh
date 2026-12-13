#!/usr/bin/env bash
# Run in a clean checkout in Google Cloud Shell with the Firebase project owner's account.
set -euo pipefail
cd "$(dirname "$0")"
project=global-e-auction
backend=auction-accounts
region=asia-southeast1
app=1:433163640455:web:032505be1562bf0b522222
export CLOUDSDK_CORE_PROJECT="$project"
firebase_cli() { npx --yes firebase-tools@15.39.0 "$@" --project "$project"; }
[[ "$(gcloud projects describe "$project" --format='value(projectNumber)')" == 433163640455 ]]
billing=$(gcloud billing projects describe "$project" --format='value(billingEnabled)')
if [[ "${billing,,}" != true ]]; then
  echo "Enable Blaze billing in Firebase before deploying."
  exit 1
fi
echo "Deploying the password-protected account preview to $project in $region. Usage can incur charges."
gcloud services enable firebaseapphosting.googleapis.com secretmanager.googleapis.com firebase.googleapis.com
gcloud firestore databases describe --database='(default)' --format='value(locationId)'
existing=$(firebase_cli apphosting:backends:get "$backend" --json | python3 -c 'import sys,json; print((json.load(sys.stdin).get("result") or {}).get("name",""))')
if [[ -z "$existing" ]]; then
  firebase_cli apphosting:backends:create --backend "$backend" --app "$app" \
    --primary-region "$region" --root-dir / --non-interactive
elif [[ "$existing" != */locations/"$region"/backends/"$backend" ]]; then
  echo "Backend name already used in another region. Stopping."
  exit 1
fi
for key in auction-session-key auction-preview-password auction-web-api-key; do
  if gcloud secrets describe "$key" >/dev/null 2>&1; then continue; fi
  if [[ "$key" == auction-web-api-key ]]; then
    value=$(curl --fail --silent --show-error -H "Authorization: Bearer $(gcloud auth print-access-token)" \
      "https://firebase.googleapis.com/v1beta1/projects/$project/webApps/$app/config" |
      python3 -c 'import json,sys; print(json.load(sys.stdin)["apiKey"])')
    [[ -n "$value" ]]
  else
    value=$(openssl rand -hex 32)
  fi
  printf %s "$value" | gcloud secrets create "$key" --replication-policy=automatic --data-file=-
  unset value
done
firebase_cli apphosting:secrets:grantaccess auction-session-key,auction-preview-password,auction-web-api-key \
  --backend "$backend" --location "$region"
firebase_cli deploy --only apphosting
firebase_cli apphosting:backends:get "$backend"
echo "Open the backend URL. View the preview password privately in Secret Manager:"
echo "https://console.cloud.google.com/security/secret-manager/secret/auction-preview-password/versions?project=$project"
