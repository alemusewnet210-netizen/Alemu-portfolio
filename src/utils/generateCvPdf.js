import { jsPDF } from 'jspdf'

const pageWidth = 210
const pageHeight = 297
const margin = 17
const contentWidth = pageWidth - margin * 2
const bodyColor = [39, 49, 69]
const mutedColor = [83, 96, 120]
const accentColor = [48, 91, 177]
const ruleColor = [218, 225, 238]
const fontFamily = 'times'
const lineSpacing = 1.5
const lineHeightInMm = (fontSize) => fontSize * lineSpacing * 25.4 / 72

const summary = 'Full-Stack Developer experienced in designing responsive front-end interfaces, RESTful back-end APIs, and relational database systems, including PostgreSQL. Builds end-to-end web applications with React, JavaScript, Node.js/Express, and PHP, and applies Python and Scikit-learn to machine-learning problems. Also brings hands-on experience with C/C++ and OpenGL graphics, with a focus on practical, maintainable software.'

const skillGroups = [
  ['Frontend', 'React, JavaScript (ES6+), HTML5, CSS3'],
  ['Backend & Databases', 'Node.js, Express, PHP, PostgreSQL'],
  ['Machine Learning & Data', 'Python, Scikit-learn, Data Analysis, Predictive Modeling'],
  ['Graphics & Systems', 'C/C++, OpenGL, Compiler Design'],
  ['Tools & Workflow', 'Git, GitHub, REST APIs, Problem Solving'],
]

const projects = [
  ['Hotel Management System', 'Built a full-stack web application for room bookings, guest records, and billing workflows using PHP, JavaScript, HTML5, and CSS3.'],
  ['Dormitory Management System', 'Developed a React-based web system to streamline student room allocation, resident tracking, and maintenance requests.'],
  ['Loan Default Prediction', 'Built and evaluated predictive machine-learning models in Python and Scikit-learn to analyze borrower data and assess credit risk.'],
  ['MAU Student Department Placement System', 'Engineered an academic placement system to organize and automate student department assignments.'],
  ['Student Cafeteria Simulation', 'Created an interactive 3D simulation environment using C/C++ and OpenGL.'],
  ['MiniC Compiler Design', 'Implemented lexical, syntactic, and language-processing stages for a custom MiniC subset.'],
]

export function createCvPdf() {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  pdf.setLineHeightFactor(lineSpacing)
  let y = margin

  pdf.setProperties({
    title: 'Alemu Sewnet - Full-Stack Developer CV',
    subject: 'Professional curriculum vitae',
    author: 'Alemu Sewnet',
  })

  const ensureSpace = (height) => {
    if (y + height > pageHeight - margin) {
      pdf.addPage()
      y = margin
    }
  }

  const addText = (text, { size = 11, style = 'normal', color = bodyColor, indent = 0, gap = 2 } = {}) => {
    pdf.setFont(fontFamily, style)
    pdf.setFontSize(size)
    pdf.setTextColor(...color)
    const lines = pdf.splitTextToSize(text, contentWidth - indent)
    const lineHeight = lineHeightInMm(size)
    ensureSpace(lines.length * lineHeight + gap)
    pdf.text(lines, margin + indent, y)
    y += lines.length * lineHeight + gap
  }

  const addSection = (title) => {
    ensureSpace(16)
    y += 2
    pdf.setFont(fontFamily, 'bold')
    pdf.setFontSize(12)
    pdf.setTextColor(...accentColor)
    pdf.text(title.toUpperCase(), margin, y)
    y += 2
    pdf.setDrawColor(...ruleColor)
    pdf.setLineWidth(0.35)
    pdf.line(margin, y, pageWidth - margin, y)
    y += 5
  }

  const addProject = ([title, description]) => {
    const titleSize = 11
    const descriptionSize = 10.5
    pdf.setFont(fontFamily, 'normal')
    pdf.setFontSize(descriptionSize)
    const lines = pdf.splitTextToSize(`- ${description}`, contentWidth - 3)
    const titleLineHeight = lineHeightInMm(titleSize)
    const descriptionLineHeight = lineHeightInMm(descriptionSize)
    ensureSpace(titleLineHeight + lines.length * descriptionLineHeight + 2)

    pdf.setFont(fontFamily, 'bold')
    pdf.setFontSize(titleSize)
    pdf.setTextColor(...bodyColor)
    pdf.text(title, margin, y)
    y += titleLineHeight

    pdf.setFont(fontFamily, 'normal')
    pdf.setFontSize(descriptionSize)
    pdf.setTextColor(...mutedColor)
    pdf.text(lines, margin + 3, y)
    y += lines.length * descriptionLineHeight + 2
  }

  pdf.setFont(fontFamily, 'bold')
  pdf.setFontSize(24)
  pdf.setTextColor(...bodyColor)
  pdf.text('Alemu Sewnet', margin, y)
  y += 10

  pdf.setFont(fontFamily, 'bold')
  pdf.setFontSize(12)
  pdf.setTextColor(...accentColor)
  pdf.text('Full-Stack Developer | Web Applications, Machine Learning & Graphics', margin, y)
  y += 8

  addText('Ethiopia | alemusewnet210@gmail.com | +251 932 261 668', { size: 10, color: mutedColor, gap: 1.5 })
  addText('LinkedIn: https://www.linkedin.com/in/alemu-sewnet', { size: 10, color: mutedColor, gap: 1.5 })
  addText('GitHub: https://github.com/alemusewnet210-netizen', { size: 10, color: mutedColor, gap: 1.5 })

  addSection('Professional Summary')
  addText(summary, { size: 11, color: bodyColor, gap: 2 })

  addSection('Technical Skills')
  for (const [group, skills] of skillGroups) {
    addText(`${group}: ${skills}`, { size: 10.5, gap: 1.5 })
  }

  addSection('Featured Projects')
  for (const project of projects) addProject(project)

  addSection('Education')
  addText('Bachelor of Science in Computer Science', { size: 11, style: 'bold', color: bodyColor, gap: 2 })

  const pageCount = pdf.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page)
    pdf.setFont(fontFamily, 'normal')
    pdf.setFontSize(9)
    pdf.setTextColor(...mutedColor)
    pdf.text(`Alemu Sewnet | ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 8, { align: 'right' })
  }

  return pdf
}

export function downloadCvPdf() {
  const pdfBlob = createCvPdf().output('blob')
  const downloadUrl = URL.createObjectURL(pdfBlob)
  const downloadLink = document.createElement('a')
  downloadLink.href = downloadUrl
  downloadLink.download = 'Alemu_Sewnet_CV.pdf'
  downloadLink.style.display = 'none'
  document.body.appendChild(downloadLink)
  downloadLink.click()
  downloadLink.remove()
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
}
