#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

// Performance metrics collector
class PerformanceAnalyzer {
  constructor() {
    this.metrics = {
      bundleSize: {},
      dependencies: {},
      components: {},
      images: {},
      routes: []
    }
  }

  analyzePackageJson() {
    const packagePath = path.join(__dirname, '../package.json')
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'))

    this.metrics.dependencies = {
      total: Object.keys(packageJson.dependencies || {}).length,
      devDependencies: Object.keys(packageJson.devDependencies || {}).length,
      size: JSON.stringify(packageJson).length
    }

    // Analyze dependency sizes (approximate)
    const nodeModulesPath = path.join(__dirname, '../node_modules')
    if (fs.existsSync(nodeModulesPath)) {
      const deps = fs.readdirSync(nodeModulesPath)
      this.metrics.dependencies.averageSize = deps.length
    }

    return this.metrics.dependencies
  }

  analyzeSourceCode() {
    const srcPath = path.join(__dirname, '../src')

    const walkDir = (dir, callback) => {
      if (!fs.existsSync(dir)) return 0
      let totalSize = 0
      let fileCount = 0

      const files = fs.readdirSync(dir)
      for (const file of files) {
        const fullPath = path.join(dir, file)
        const stat = fs.statSync(fullPath)

        if (stat.isDirectory()) {
          const result = walkDir(fullPath, callback)
          totalSize += result.size
          fileCount += result.count
        } else {
          totalSize += stat.size
          fileCount++
          if (callback) callback(fullPath, stat)
        }
      }

      return { size: totalSize, count: fileCount }
    }

    const result = walkDir(srcPath, (filePath, stat) => {
      const ext = path.extname(filePath)
      if (!this.metrics.components[ext]) {
        this.metrics.components[ext] = { count: 0, size: 0 }
      }
      this.metrics.components[ext].count++
      this.metrics.components[ext].size += stat.size
    })

    this.metrics.components.total = result

    return this.metrics.components
  }

  analyzeImages() {
    const publicPath = path.join(__dirname, '../public')

    if (!fs.existsSync(publicPath)) {
      this.metrics.images = { total: 0, totalSize: 0 }
      return this.metrics.images
    }

    let totalSize = 0
    let imageCount = 0
    const imageTypes = {}

    const walkDir = (dir) => {
      const files = fs.readdirSync(dir)
      for (const file of files) {
        const fullPath = path.join(dir, file)
        const stat = fs.statSync(fullPath)

        if (stat.isDirectory()) {
          walkDir(fullPath)
        } else {
          const ext = path.extname(file).toLowerCase()
          if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.avif'].includes(ext)) {
            totalSize += stat.size
            imageCount++
            imageTypes[ext] = (imageTypes[ext] || 0) + 1
          }
        }
      }
    }

    walkDir(publicPath)

    this.metrics.images = {
      total: imageCount,
      totalSize,
      averageSize: imageCount > 0 ? Math.round(totalSize / imageCount) : 0,
      types: imageTypes
    }

    return this.metrics.images
  }

  analyzeRoutes() {
    const appPath = path.join(__dirname, '../src/app')

    if (!fs.existsSync(appPath)) {
      this.metrics.routes = []
      return this.metrics.routes
    }

    const findRoutes = (dir, basePath = '') => {
      const routes = []
      const files = fs.readdirSync(dir)

      for (const file of files) {
        const fullPath = path.join(dir, file)
        const stat = fs.statSync(fullPath)

        if (stat.isDirectory()) {
          routes.push(...findRoutes(fullPath, `${basePath}/${file}`))
        } else if (file === 'page.tsx' || file === 'page.js') {
          routes.push(basePath || '/')
        } else if (file.includes('route.')) {
          // API route
          const routeType = file.includes('route.ts') ? 'ts' : 'js'
          routes.push({
            path: `${basePath}/api`,
            type: 'api',
            file
          })
        }
      }

      return routes
    }

    this.metrics.routes = findRoutes(appPath)
    return this.metrics.routes
  }

  generateReport() {
    this.analyzePackageJson()
    this.analyzeSourceCode()
    this.analyzeImages()
    this.analyzeRoutes()

    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalDependencies: this.metrics.dependencies.total,
        sourceFiles: this.metrics.components.total?.count || 0,
        sourceSize: this.formatBytes(this.metrics.components.total?.size || 0),
        imageCount: this.metrics.images.total,
        imageSize: this.formatBytes(this.metrics.images.totalSize),
        routeCount: this.metrics.routes.length
      },
      details: this.metrics
    }

    return report
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  saveReport() {
    const report = this.generateReport()
    const reportPath = path.join(__dirname, '../performance-report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))

    console.log('📊 Performance Analysis Report')
    console.log('================================')
    console.log(`Generated: ${report.timestamp}`)
    console.log('')
    console.log('📦 Dependencies:')
    console.log(`  Total: ${report.summary.totalDependencies}`)
    console.log(`  Dev: ${this.metrics.dependencies.devDependencies}`)
    console.log('')
    console.log('📁 Source Code:')
    console.log(`  Files: ${report.summary.sourceFiles}`)
    console.log(`  Size: ${report.summary.sourceSize}`)
    console.log('')
    console.log('🖼️  Images:')
    console.log(`  Count: ${report.summary.imageCount}`)
    console.log(`  Size: ${report.summary.imageSize}`)
    console.log(`  Average: ${this.formatBytes(this.metrics.images.averageSize)}`)
    console.log('')
    console.log('🛣️  Routes:')
    console.log(`  Count: ${report.summary.routeCount}`)
    console.log(`  Pages: ${this.metrics.routes.filter(r => typeof r === 'string').length}`)
    console.log(`  APIs: ${this.metrics.routes.filter(r => typeof r === 'object').length}`)
    console.log('')
    console.log(`📄 Full report saved to: ${reportPath}`)

    return report
  }
}

// Run analysis
if (require.main === module) {
  const analyzer = new PerformanceAnalyzer()
  analyzer.saveReport()
}

module.exports = PerformanceAnalyzer