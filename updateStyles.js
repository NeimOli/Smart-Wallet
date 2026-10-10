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

  // 1. Add useTheme import if missing
  if (!content.includes("import { useTheme } from '../contexts/ThemeContext'")) {
    content = content.replace(
      "import { db } from '../firebase/config';",
      "import { db } from '../firebase/config';\nimport { useTheme } from '../contexts/ThemeContext';"
    );
  }

  // 2. Change const styles = StyleSheet.create({ to const getStyles = (colors, isDark) => StyleSheet.create({
  if (content.includes('const styles = StyleSheet.create({')) {
    content = content.replace(
      'const styles = StyleSheet.create({',
      'const getStyles = (colors, isDark) => StyleSheet.create({'
    );
  }

  // 3. Find component declaration to inject const styles = getStyles(colors, isDarkMode);
  if (filePath.includes('SmartyChatModal.js')) {
    if (!content.includes('const styles = getStyles(')) {
      content = content.replace(
        'const SmartyChatModal = ({',
        'const SmartyChatModal = ({\n'
      );
      // Wait, SmartyChatModal takes props. Let's find `const [messages, setMessages] = useState([]);`
      content = content.replace(
        'const [messages, setMessages] = useState([]);',
        'const { colors, isDarkMode } = useTheme();\n  const styles = getStyles(colors, isDarkMode);\n  const [messages, setMessages] = useState([]);'
      );
    }
  } else if (filePath.includes('DashboardScreen.js')) {
    if (!content.includes('const styles = getStyles(')) {
      content = content.replace(
        'const [user, setUser] = useState(null);',
        'const styles = getStyles(colors, isDarkMode);\n  const [user, setUser] = useState(null);'
      );
    }
  }

  // 4. Do some basic color replacements for dark mode
  content = content.replace(/backgroundColor: '#fff'/g, "backgroundColor: colors.card");
  content = content.replace(/backgroundColor: '#ffffff'/g, "backgroundColor: colors.card");
  content = content.replace(/backgroundColor: '#FFFFFF'/g, "backgroundColor: colors.card");
  
  content = content.replace(/backgroundColor: '#F3F4F6'/g, "backgroundColor: colors.background");
  content = content.replace(/backgroundColor: '#F8FAFC'/g, "backgroundColor: colors.background");
  content = content.replace(/backgroundColor: '#f5f5f5'/g, "backgroundColor: colors.background");
  
  content = content.replace(/color: '#000'/g, "color: colors.text");
  content = content.replace(/color: '#1F2937'/g, "color: colors.text");
  content = content.replace(/color: '#0F172A'/g, "color: colors.text");
  content = content.replace(/color: '#333'/g, "color: colors.text");
  
  content = content.replace(/color: '#666'/g, "color: colors.textSecondary");
  content = content.replace(/color: '#4B5563'/g, "color: colors.textSecondary");
  content = content.replace(/color: '#475569'/g, "color: colors.textSecondary");
  content = content.replace(/color: '#64748B'/g, "color: colors.textSecondary");

  content = content.replace(/borderColor: '#eee'/g, "borderColor: colors.border");
  content = content.replace(/borderColor: '#E5E7EB'/g, "borderColor: colors.border");
  content = content.replace(/borderColor: '#E2E8F0'/g, "borderColor: colors.border");
  content = content.replace(/borderBottomColor: '#F3F4F6'/g, "borderBottomColor: colors.border");
  content = content.replace(/borderBottomColor: '#E2E8F0'/g, "borderBottomColor: colors.border");

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Updated ${filePath}`);
}
