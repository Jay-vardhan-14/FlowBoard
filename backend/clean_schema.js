const fs = require('fs');
let schema = fs.readFileSync('c:/DISK A/project 2/backend/prisma/schema.prisma', 'utf8');
schema = schema.replace(/provider\s*=\s*"postgresql"/g, 'provider = "sqlite"');
schema = schema.replace(/@db\.[a-zA-Z0-9_]+\([^)]*\)/g, '');
schema = schema.replace(/@db\.[a-zA-Z0-9_]+/g, '');
fs.writeFileSync('c:/DISK A/project 2/backend/prisma/schema.prisma', schema);
