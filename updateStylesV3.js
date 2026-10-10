const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'screens', 'DashboardScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

// Container backgrounds
content = content.replace(/backgroundColor:\s*['"]#(F8F9FF|f8f9ff|f0f8ff|F0F8FF)['"]/g, "backgroundColor: colors.background");

// Secondary background tints for bubbles, icons, borders
content = content.replace(/backgroundColor:\s*['"]#(F0F4FF|f0f4ff|EBF5FF|ebf5ff)['"]/g, "backgroundColor: isDark ? '#1E1B4B' : '#F0F4FF'");

// Muted texts
content = content.replace(/color:\s*['"]#(8B5CF6|8b5cf6|667eea|667EEA)['"]/g, "color: isDark ? '#A78BFA' : '#8B5CF6'");

fs.writeFileSync(filePath, content, 'utf8');
console.log('Fixed additional DashboardScreen styles.');
