#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

// Security scanner for common vulnerabilities
class SecurityScanner {
  constructor() {
    this.vulnerabilities = []
    this.stats = {
      filesScanned: 0,
      vulnerabilitiesFound: 0,
      highRisk: 0,
      mediumRisk: 0,
      lowRisk: 0
    }
  }

  scanFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8')
    const ext = path.extname(filePath)

    this.stats.filesScanned++

    // Check for common security issues
    this.checkHardcodedSecrets(content, filePath)
    this.checkSqlInjection(content, filePath)
    this.checkXss(content, filePath)
    this.checkInsecureImports(content, filePath)
    this.checkEvalUsage(content, filePath)
    this.checkDebugCode(content, filePath)

    if (ext === '.js' || ext === '.ts') {
      this.checkNodeSecurityIssues(content, filePath)
    }
  }

  checkHardcodedSecrets(content, filePath) {
    const secretPatterns = [
      { pattern: /password\s*=\s*['"][^'"]+['"]/, risk: 'high', message: 'Hardcoded password detected' },
      { pattern: /api[_-]?key\s*=\s*['"][^'"]+['"]/, risk: 'high', message: 'Hardcoded API key detected' },
      { pattern: /secret\s*=\s*['"][^'"]+['"]/, risk: 'high', message: 'Hardcoded secret detected' },
      { pattern: /token\s*=\s*['"][^'"]+['"]/, risk: 'medium', message: 'Hardcoded token detected' },
      { pattern: /private[_-]?key\s*=\s*['"][^'"]+['"]/, risk: 'high', message: 'Hardcoded private key detected' }
    ]

    secretPatterns.forEach(({ pattern, risk, message }) => {
      if (pattern.test(content)) {
        this.addVulnerability({
          file: filePath,
          line: this.getLineNumber(content, pattern),
          risk,
          message,
          type: 'hardcoded_secret'
        })
      }
    })
  }

  checkSqlInjection(content, filePath) {
    const sqlPatterns = [
      { pattern: /query\s*=\s*['"][^'"]*\$\{[^}]*\}[^'"]*['"]/, risk: 'high', message: 'Possible SQL injection via template literal' },
      { pattern: /execute\s*\(\s*['"][^'"]*\+/, risk: 'high', message: 'Possible SQL injection via string concatenation' },
      { pattern: new RegExp('SELECT.*FROM.*WHERE.*\\+.*[\'"]', 'i'), risk: 'high', message: 'Possible SQL injection in SELECT statement' }
    ]

    sqlPatterns.forEach(({ pattern, risk, message }) => {
      if (pattern.test(content)) {
        this.addVulnerability({
          file: filePath,
          line: this.getLineNumber(content, pattern),
          risk,
          message,
          type: 'sql_injection'
        })
      }
    })
  }

  checkXss(content, filePath) {
    const xssPatterns = [
      { pattern: /dangerouslySetInnerHTML/, risk: 'high', message: 'Use of dangerouslySetInnerHTML' },
      { pattern: /innerHTML\s*=/, risk: 'medium', message: 'Direct innerHTML assignment' },
      { pattern: /document\.write/, risk: 'medium', message: 'Use of document.write' },
      { pattern: /eval\s*\(/, risk: 'high', message: 'Use of eval function' }
    ]

    xssPatterns.forEach(({ pattern, risk, message }) => {
      if (pattern.test(content)) {
        this.addVulnerability({
          file: filePath,
          line: this.getLineNumber(content, pattern),
          risk,
          message,
          type: 'xss'
        })
      }
    })
  }

  checkInsecureImports(content, filePath) {
    const insecurePatterns = [
      { pattern: /require\s*\(\s*['"]eval['"]\s*\)/, risk: 'high', message: 'Import of eval module' },
      { pattern: /require\s*\(\s*['"]child_process['"]\s*\)/, risk: 'medium', message: 'Import of child_process module' },
      { pattern: /import.*from\s*['"]eval['"]/, risk: 'high', message: 'Import of eval module' }
    ]

    insecurePatterns.forEach(({ pattern, risk, message }) => {
      if (pattern.test(content)) {
        this.addVulnerability({
          file: filePath,
          line: this.getLineNumber(content, pattern),
          risk,
          message,
          type: 'insecure_import'
        })
      }
    })
  }

  checkEvalUsage(content, filePath) {
    const evalPatterns = [
      { pattern: /eval\s*\(/, risk: 'high', message: 'Use of eval function' },
      { pattern: /Function\s*\(\s*['"]/, risk: 'high', message: 'Use of Function constructor' },
      { pattern: /setTimeout\s*\(\s*['"][^'"]*['"]/, risk: 'medium', message: 'setTimeout with string argument' }
    ]

    evalPatterns.forEach(({ pattern, risk, message }) => {
      if (pattern.test(content)) {
        this.addVulnerability({
          file: filePath,
          line: this.getLineNumber(content, pattern),
          risk,
          message,
          type: 'eval_usage'
        })
      }
    })
  }

  checkDebugCode(content, filePath) {
    const debugPatterns = [
      { pattern: /console\.log/, risk: 'low', message: 'Console.log statement found' },
      { pattern: /console\.debug/, risk: 'low', message: 'Console.debug statement found' },
      { pattern: /debugger;/, risk: 'medium', message: 'Debugger statement found' },
      { pattern: /process\.env\.NODE_ENV\s*===\s*['"]development['"]/, risk: 'low', message: 'Development environment check' }
    ]

    debugPatterns.forEach(({ pattern, risk, message }) => {
      if (pattern.test(content)) {
        this.addVulnerability({
          file: filePath,
          line: this.getLineNumber(content, pattern),
          risk,
          message,
          type: 'debug_code'
        })
      }
    })
  }

  checkNodeSecurityIssues(content, filePath) {
    const nodePatterns = [
      { pattern: /fs\..*Sync/, risk: 'medium', message: 'Synchronous file system operation' },
      { pattern: /require\s*\(\s*['"]http['"]\s*\)/, risk: 'medium', message: 'Use of http module (prefer https)' },
      { pattern: /crypto\.createCipher/, risk: 'high', message: 'Use of deprecated createCipher (insecure)' }
    ]

    nodePatterns.forEach(({ pattern, risk, message }) => {
      if (pattern.test(content)) {
        this.addVulnerability({
          file: filePath,
          line: this.getLineNumber(content, pattern),
          risk,
          message,
          type: 'node_security'
        })
      }
    })
  }

  getLineNumber(content, pattern) {
    const lines = content.split('\n')
    for (let i = 0; i < lines.length; i++) {
      if (pattern.test(lines[i])) {
        return i + 1
      }
    }
    return 0
  }

  addVulnerability(vulnerability) {
    this.vulnerabilities.push(vulnerability)
    this.stats.vulnerabilitiesFound++
    this.stats[`${vulnerability.risk}Risk`]++
  }

  scanDirectory(dirPath) {
    if (!fs.existsSync(dirPath)) return

    const files = fs.readdirSync(dirPath)
    for (const file of files) {
      const fullPath = path.join(dirPath, file)
      const stat = fs.statSync(fullPath)

      if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        this.scanDirectory(fullPath)
      } else if (stat.isFile() && /\.(js|ts|jsx|tsx|json)$/.test(file)) {
        this.scanFile(fullPath)
      }
    }
  }

  generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      stats: this.stats,
      vulnerabilities: this.vulnerabilities.sort((a, b) => {
        const riskOrder = { high: 0, medium: 1, low: 2 }
        return riskOrder[a.risk] - riskOrder[b.risk]
      }),
      summary: {
        critical: this.stats.highRisk > 0,
        totalIssues: this.stats.vulnerabilitiesFound,
        recommendations: this.getRecommendations()
      }
    }

    return report
  }

  getRecommendations() {
    const recommendations = []

    if (this.stats.highRisk > 0) {
      recommendations.push('Address high-risk vulnerabilities immediately')
    }

    if (this.stats.mediumRisk > 0) {
      recommendations.push('Review and fix medium-risk issues before production')
    }

    if (this.vulnerabilities.some(v => v.type === 'hardcoded_secret')) {
      recommendations.push('Move all secrets to environment variables')
    }

    if (this.vulnerabilities.some(v => v.type === 'sql_injection')) {
      recommendations.push('Use parameterized queries to prevent SQL injection')
    }

    if (this.vulnerabilities.some(v => v.type === 'xss')) {
      recommendations.push('Implement proper input sanitization and CSP headers')
    }

    return recommendations
  }

  saveReport() {
    const report = this.generateReport()
    const reportPath = path.join(__dirname, '../security-report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))

    console.log('🔒 Security Scan Report')
    console.log('========================')
    console.log(`Generated: ${report.timestamp}`)
    console.log('')
    console.log(`📊 Statistics:`)
    console.log(`  Files scanned: ${this.stats.filesScanned}`)
    console.log(`  Vulnerabilities found: ${this.stats.vulnerabilitiesFound}`)
    console.log(`  High risk: ${this.stats.highRisk}`)
    console.log(`  Medium risk: ${this.stats.mediumRisk}`)
    console.log(`  Low risk: ${this.stats.lowRisk}`)
    console.log('')

    if (this.stats.vulnerabilitiesFound > 0) {
      console.log('🚨 Critical Issues:')
      const highRiskIssues = this.vulnerabilities.filter(v => v.risk === 'high')
      highRiskIssues.slice(0, 5).forEach(issue => {
        console.log(`  ${path.relative(process.cwd(), issue.file)}:${issue.line} - ${issue.message}`)
      })
      if (highRiskIssues.length > 5) {
        console.log(`  ... and ${highRiskIssues.length - 5} more`)
      }
      console.log('')
    }

    console.log('💡 Recommendations:')
    report.summary.recommendations.forEach(rec => {
      console.log(`  • ${rec}`)
    })
    console.log('')
    console.log(`📄 Full report saved to: ${reportPath}`)

    return report
  }
}

// Run security scan
if (require.main === module) {
  const scanner = new SecurityScanner()

  // Scan source code
  scanner.scanDirectory(path.join(__dirname, '../src'))

  // Scan scripts
  scanner.scanDirectory(path.join(__dirname, '../scripts'))

  // Scan config files
  scanner.scanDirectory(path.join(__dirname, '../'))

  scanner.saveReport()
}

module.exports = SecurityScanner