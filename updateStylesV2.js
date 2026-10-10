const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  path.join(__dirname, 'src', 'components', 'SmartyChatModal.js'),
  path.join(__dirname, 'src', 'screens', 'DashboardScreen.js')
];

for (const filePath of filesToUpdate) {
  if (!fs.existsSync(filePath)) {
    console.log(`File not found: ${filePath}`);
    continue;
  }

  let content = fs.readFileSync(filePath, 'utf8');

  // Backgrounds
  content = content.replace(/backgroundColor:\s*['"]#(fff|ffffff|FFFFFF)['"]/g, "backgroundColor: colors.card");
  content = content.replace(/backgroundColor:\s*['"]#(F3F4F6|f3f4f6|F8FAFC|f8fafc|F1F5F9|f1f5f9|F9FAFB|f9fafb|f5f5f5|F5F5F5)['"]/g, "backgroundColor: colors.background");

  // Secondary backgrounds for bubbles or inputs
  content = content.replace(/backgroundColor:\s*['"]#(F0FDF4|f0fdf4|DCFCE7|dcfce7)['"]/g, "backgroundColor: isDark ? '#064E3B' : '#DCFCE7'");
  content = content.replace(/backgroundColor:\s*['"]#(EEF2FF|eef2ff|E0E7FF|e0e7ff)['"]/g, "backgroundColor: isDark ? '#3730A3' : '#EEF2FF'");
  content = content.replace(/backgroundColor:\s*['"]#(FEE2E2|fee2e2|FECACA|fecaca)['"]/g, "backgroundColor: isDark ? '#7F1D1D' : '#FEE2E2'");
  
  // Texts
  content = content.replace(/color:\s*['"]#(000|000000|1F2937|1f2937|0F172A|0f172a|333|333333)['"]/g, "color: colors.text");
  content = content.replace(/color:\s*['"]#(666|666666|4B5563|4b5563|475569|475569|64748B|64748b)['"]/g, "color: colors.textSecondary");
  
  // Borders
  content = content.replace(/borderColor:\s*['"]#(eee|eeeeee|E5E7EB|e5e7eb|E2E8F0|e2e8f0|F3F4F6|f3f4f6)['"]/g, "borderColor: colors.border");
  content = content.replace(/borderBottomColor:\s*['"]#(eee|eeeeee|E5E7EB|e5e7eb|E2E8F0|e2e8f0|F3F4F6|f3f4f6)['"]/g, "borderBottomColor: colors.border");
  content = content.replace(/borderTopColor:\s*['"]#(eee|eeeeee|E5E7EB|e5e7eb|E2E8F0|e2e8f0|F3F4F6|f3f4f6)['"]/g, "borderTopColor: colors.border");

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Updated ${filePath}`);
}
