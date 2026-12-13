#!/usr/bin/env bash
# Run from a clean checkout in Google Cloud Shell. No service account keys.
set -euo pipefail
cd "$(dirname "$0")"
project=global-e-auction
number=433163640455
region=${REGION:-asia-south1}
service=auction-preview
account="$service@$project.iam.gserviceaccount.com"
export CLOUDSDK_CORE_PROJECT="$project"
[[ "$(gcloud projects describe "$project" --format='value(projectNumber)')" == "$number" ]]
billing=$(gcloud billing projects describe "$project" --format='value(billingEnabled)')
if [[ "${billing,,}" != true ]]; then
  echo "Link a billing account at https://console.cloud.google.com/billing/linkedaccount?project=$project"
  exit 1
fi
echo "Private test service in $region. Cloud Build, Run, Storage and Secret Manager may incur charges."
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  iam.googleapis.com secretmanager.googleapis.com storage.googleapis.com \
  identitytoolkit.googleapis.com firestore.googleapis.com
gcloud firestore databases describe --database='(default)' --format='value(locationId)'
if ! gcloud iam service-accounts describe "$account" >/dev/null 2>&1; then
  gcloud iam service-accounts create "$service" --display-name="Auction private preview"
fi
builder="$service-build@$project.iam.gserviceaccount.com"
if ! gcloud iam service-accounts describe "$builder" >/dev/null 2>&1; then
  gcloud iam service-accounts create "$service-build" --display-name="Auction source builds"
fi
gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$builder" \
  --role=roles/run.builder --condition=None --quiet >/dev/null
for role in datastore.user firebaseauth.admin; do
  gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$account" \
    --role="roles/$role" --condition=None --quiet >/dev/null
done
for name in jwt web-key; do
  secret="$service-$name"
  if ! gcloud secrets describe "$secret" >/dev/null 2>&1; then
    if [[ "$name" == jwt ]]; then
      value=$(openssl rand -hex 32)
    else
      read -r -s -p "Paste Firebase Web API key and press Enter: " value
      echo
      [[ "$value" =~ ^AIza[A-Za-z0-9_-]{35}$ ]] || { echo 'Invalid Web API key format'; exit 1; }
    fi
    printf %s "$value" | gcloud secrets create "$secret" --replication-policy=automatic --data-file=-
    unset value
  fi
  gcloud secrets add-iam-policy-binding "$secret" --member="serviceAccount:$account" \
    --role=roles/secretmanager.secretAccessor --quiet >/dev/null
done
volumes=()
for folder in data uploads; do
  bucket="$project-$number-$service-$folder"
  if ! gcloud storage buckets describe "gs://$bucket" >/dev/null 2>&1; then
    gcloud storage buckets create "gs://$bucket" --location="$region" --uniform-bucket-level-access --public-access-prevention
  fi
  [[ "$(gcloud storage buckets describe "gs://$bucket" --format='value(projectNumber)' --raw)" == "$number" ]]
  gcloud storage buckets add-iam-policy-binding "gs://$bucket" --member="serviceAccount:$account" \
    --role=roles/storage.objectUser >/dev/null
  path=/app/uploads
  if [[ "$folder" == data ]]; then path=/app/server/data; fi
  volumes+=("--add-volume=name=$folder,type=cloud-storage,bucket=$bucket,mount-options=uid=1000;gid=1000;implicit-dirs"
            "--add-volume-mount=volume=$folder,mount-path=$path")
done
gcloud run deploy "$service" --source=. --region="$region" --service-account="$account" \
  --build-service-account="projects/$project/serviceAccounts/$builder" \
  --no-allow-unauthenticated --execution-environment=gen2 --port=8080 --memory=1Gi \
  --concurrency=1 --max-instances=1 --min-instances=0 \
  --set-env-vars="FIREBASE_PROJECT_ID=$project,MARKETPLACE_PREVIEW=true" \
  --set-secrets="JWT_SECRET=$service-jwt:latest,FIREBASE_WEB_API_KEY=$service-web-key:latest" \
  "${volumes[@]}" --quiet
echo 'Use Cloud Shell Web Preview on port 8080. Stop the proxy with Ctrl+C.'
gcloud run services proxy "$service" --region="$region" --port=8080
