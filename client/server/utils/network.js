const os = require('os');

function getLocalIpAddress() {
  const interfaces = os.networkInterfaces();
  for (const interfaceName of Object.keys(interfaces)) {
    const netInterface = interfaces[interfaceName];
    if (!netInterface) continue;
    for (const alias of netInterface) {
      if (alias.family === 'IPv4' && !alias.internal) {
        // Prefer standard private IP ranges (192.168.x.x, 10.x.x.x, 172.16.x.x - 172.31.x.x)
        if (alias.address.startsWith('192.168.') || 
            alias.address.startsWith('10.') || 
            alias.address.startsWith('172.')) {
          return alias.address;
        }
      }
    }
  }
  
  // Fallback to any non-internal IPv4
  for (const interfaceName of Object.keys(interfaces)) {
    const netInterface = interfaces[interfaceName];
    if (!netInterface) continue;
    for (const alias of netInterface) {
      if (alias.family === 'IPv4' && !alias.internal) {
        return alias.address;
      }
    }
  }

  return '127.0.0.1';
}

module.exports = { getLocalIpAddress };
