#!/bin/bash
set -e

# Configuration
IMAGE_NAME="pizzapp"
IMAGE_TAG="${1:-latest}"
REGISTRY="${REGISTRY:-}"  # Set your registry, e.g., "ghcr.io/username" or "docker.io/username"
NAMESPACE="${NAMESPACE:-default}"
RELEASE_NAME="pizzapp"

echo "🍕 Deploying The Iron Pizzeria..."

# Build the Docker image
echo "📦 Building Docker image..."
if [ -n "$REGISTRY" ]; then
    FULL_IMAGE="${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}"
else
    FULL_IMAGE="${IMAGE_NAME}:${IMAGE_TAG}"
fi

docker build -t "${FULL_IMAGE}" .

# Push to registry if specified
if [ -n "$REGISTRY" ]; then
    echo "🚀 Pushing image to registry..."
    docker push "${FULL_IMAGE}"
fi

# Check if cert-manager is installed
if ! kubectl get crd certificates.cert-manager.io &> /dev/null; then
    echo "⚠️  cert-manager not found. Installing..."
    kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.3/cert-manager.yaml
    echo "⏳ Waiting for cert-manager to be ready..."
    kubectl wait --for=condition=available --timeout=300s deployment/cert-manager -n cert-manager
    kubectl wait --for=condition=available --timeout=300s deployment/cert-manager-webhook -n cert-manager
fi

# Check if nginx ingress controller is installed
if ! kubectl get ingressclass nginx &> /dev/null; then
    echo "⚠️  nginx ingress controller not found. Installing..."
    kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.9.5/deploy/static/provider/cloud/deploy.yaml
    echo "⏳ Waiting for ingress controller to be ready..."
    kubectl wait --for=condition=available --timeout=300s deployment/ingress-nginx-controller -n ingress-nginx
fi

# Deploy with Helm
echo "🎯 Deploying with Helm..."
helm upgrade --install "${RELEASE_NAME}" ./helm/pizzapp \
    --namespace "${NAMESPACE}" \
    --create-namespace \
    --set image.repository="${REGISTRY:+${REGISTRY}/}${IMAGE_NAME}" \
    --set image.tag="${IMAGE_TAG}"

echo ""
echo "✅ Deployment complete!"
echo ""
echo "🔍 Check status with:"
echo "   kubectl get pods -l app.kubernetes.io/name=pizzapp"
echo "   kubectl get ingress"
echo "   kubectl get certificate"
echo ""
echo "🌐 Your app will be available at:"
echo "   https://pizza.ltu-m7011e-johan.se"
echo ""
echo "⏳ Note: TLS certificate may take a few minutes to provision."
