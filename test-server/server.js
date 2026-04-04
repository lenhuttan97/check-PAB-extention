#!/usr/bin/env node
/**
 * Simple HTTP server for testing PAB extension
 * Run: node test-server.js
 * Then open: http://localhost:8080/samples/index.html
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8080;
const ROOT_DIR = path.join(__dirname, '..');

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
    // Remove query string and decode URI
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    
    // Default to samples/index.html
    if (urlPath === '/') {
        urlPath = '/samples/index.html';
    }
    
    const filePath = path.join(ROOT_DIR, urlPath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    
    console.log(`[${new Date().toISOString()}] ${req.method} ${urlPath} -> ${filePath}`);
    
    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('404 Not Found');
            } else {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('500 Internal Server Error');
            }
            return;
        }
        
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
    });
});

server.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║         PAB Extension Test Server                     ║
╠═══════════════════════════════════════════════════════╣
║  Server running at: http://localhost:${PORT}              ║
║                                                       ║
║  Sample files:                                        ║
║  - http://localhost:${PORT}/samples/index.html          ║
║  - http://localhost:${PORT}/samples/index-2.html         ║
║                                                       ║
║  Press Ctrl+C to stop                                 ║
╚═══════════════════════════════════════════════════════╝
    `);
});