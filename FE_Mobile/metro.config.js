const { getDefaultConfig } = require("expo/metro-config");
const path = require('node:path');
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../shared')];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];

if (process.env.TRODAY_PHONE_IP) {
    const enhance = config.server.enhanceMiddleware;
    config.server.enhanceMiddleware = (middleware, server) => {
        const handle = enhance ? enhance(middleware, server) : middleware;
        return (req, res, next) => {
            // iOS also accepts a normal JS response, which Expo can compress over Wi-Fi.
            if (req.headers.accept === 'multipart/mixed' && req.url.includes('.bundle?')) {
                const url = new URL(req.url, 'http://localhost');
                if (url.pathname.endsWith('.bundle') && url.searchParams.get('platform') === 'ios') {
                    req.headers.accept = 'application/javascript';
                }
            }
            return handle(req, res, next);
        };
    };
}
module.exports = config;
