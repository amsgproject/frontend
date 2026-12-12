// Configuration lue au démarrage. En production, le conteneur réécrit ce fichier
// à partir de la variable d'environnement API_URL (voir docker/40-config.sh).
window.__CONFIG__ = { apiUrl: 'http://localhost:3000/graphql' };
