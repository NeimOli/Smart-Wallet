const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'screens', 'DashboardScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

const targetStr = `            {/* Appearance Settings */}
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>Appearance</Text>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Theme Mode</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  {['system', 'light', 'dark'].map((mode) => (
                    <TouchableOpacity
                      key={mode}
                      onPress={() => updateTheme(mode)}
                      style={[
                        {
                          flex: 1,
                          paddingVertical: 12,
                          alignItems: 'center',
                          borderRadius: 12,
                          borderWidth: 1.5,
                          borderColor: themeMode === mode ? '#4F46E5' : '#E2E8F0',
                          backgroundColor: themeMode === mode ? '#EEF2FF' : '#F8FAFC'
                        }
                      ]}
                    >
                      <Ionicons 
                        name={mode === 'system' ? 'phone-portrait-outline' : mode === 'dark' ? 'moon' : 'sunny'} 
                        size={20} 
                        color={themeMode === mode ? '#4F46E5' : '#64748B'} 
                        style={{ marginBottom: 4 }}
                      />
                      <Text style={{
                        fontSize: 13,
                        fontWeight: themeMode === mode ? '700' : '500',
                        color: themeMode === mode ? '#4F46E5' : '#64748B',
                        textTransform: 'capitalize'
                      }}>
                        {mode}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>`;

const replacementStr = `            {/* Appearance Settings */}
            <View style={styles.profileSection}>
              <Text style={styles.profileSectionTitle}>Appearance</Text>
              
              <View style={styles.profileInfoItem}>
                <Text style={styles.profileInfoLabel}>Theme Mode</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  {['system', 'light', 'dark'].map((mode) => {
                    const isSelected = themeMode === mode;
                    const bgColor = isSelected 
                      ? (isDarkMode ? '#3730A3' : '#EEF2FF') 
                      : (isDarkMode ? '#1E293B' : colors.card);
                    const borderColor = isSelected 
                      ? '#4F46E5' 
                      : (isDarkMode ? '#334155' : colors.border);
                    const textColor = isSelected 
                      ? (isDarkMode ? '#E0E7FF' : '#4F46E5') 
                      : (isDarkMode ? '#94A3B8' : colors.textSecondary);

                    return (
                      <TouchableOpacity
                        key={mode}
                        onPress={() => updateTheme(mode)}
                        style={[
                          {
                            flex: 1,
                            paddingVertical: 14,
                            alignItems: 'center',
                            borderRadius: 14,
                            borderWidth: 1.5,
                            borderColor: borderColor,
                            backgroundColor: bgColor,
                            shadowColor: isSelected ? '#4F46E5' : 'transparent',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: isSelected ? 0.2 : 0,
                            shadowRadius: 4,
                            elevation: isSelected ? 2 : 0,
                          }
                        ]}
                      >
                        <Ionicons 
                          name={mode === 'system' ? 'phone-portrait-outline' : mode === 'dark' ? 'moon' : 'sunny'} 
                          size={22} 
                          color={textColor} 
                          style={{ marginBottom: 6 }}
                        />
                        <Text style={{
                          fontSize: 13,
                          fontWeight: isSelected ? '700' : '600',
                          color: textColor,
                          textTransform: 'capitalize'
                        }}>
                          {mode}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>`;

content = content.replace(targetStr, replacementStr);
fs.writeFileSync(filePath, content, 'utf8');
console.log('Fixed Appearance settings UI!');
