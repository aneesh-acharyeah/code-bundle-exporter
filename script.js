document.addEventListener("DOMContentLoaded", () => {
  const app = document.getElementById("app");
  const fileInput = document.getElementById("fileInput");
  const dropZone = document.getElementById("dropZone");
  const beautifyToggle = document.getElementById("beautifyToggle");
  const lineNumbersToggle = document.getElementById("lineNumbersToggle");
  const fontSizeSelect = document.getElementById("fontSizeSelect");

  const exportPdfBtn = document.getElementById("exportPdfBtn");
  const exportDocxBtn = document.getElementById("exportDocxBtn");
  const exportTxtBtn = document.getElementById("exportTxtBtn");

  const copyAllBtn = document.getElementById("copyAllBtn");
  const clearBtn = document.getElementById("clearBtn");

  const statsFiles = document.getElementById("statsFiles");
  const statsLines = document.getElementById("statsLines");
  const statsChars = document.getElementById("statsChars");

  const filesList = document.getElementById("filesList");
  const previewHint = document.getElementById("previewHint");

  const themeToggle = document.getElementById("themeToggle");

  const labelModeRadios = document.querySelectorAll('input[name="labelMode"]');
const folderInput = document.getElementById("folderInput");

folderInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (files.length) handleFiles(files);
  folderInput.value = "";
});

  // jsPDF global
  const { jsPDF } = window.jspdf || {};

  // Internal state
  let filesState = [];
  let idCounter = 0;
  let fileLabelMode = "name"; // "name" | "path"

  // ---- THEME ----
  function applySavedTheme() {
    const saved = localStorage.getItem("code-export-theme");
    if (saved === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      themeToggle.textContent = "☀️";
    } else {
      document.documentElement.removeAttribute("data-theme");
      themeToggle.textContent = "🌙";
    }
  }

  applySavedTheme();

  themeToggle.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    if (isLight) {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("code-export-theme", "dark");
      themeToggle.textContent = "🌙";
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("code-export-theme", "light");
      themeToggle.textContent = "☀️";
    }
  });

  // ---- LABEL MODE (Name vs Path) ----

  function getFileDisplayLabel(file) {
    if (fileLabelMode === "path" && file.pathLabel) {
      return file.pathLabel;
    }
    return file.name;
  }

  labelModeRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        fileLabelMode = radio.value; // "name" or "path"
        render();
      }
    });
  });

  // ---- FILE HANDLING ----

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("drag-over");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length) {
      handleFiles(files);
    }
  });

  fileInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) {
      handleFiles(files);
      // Reset input so re-selecting same files still triggers change
      fileInput.value = "";
    }
  });

  function handleFiles(files) {
    files.forEach((file) => {
      if (!file || !file.name) return;
      readFile(file);
    });
  }

  function readFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawContent = e.target.result || "";
      const ext = (file.name.split(".").pop() || "").toLowerCase();

      const formattedContent = beautifyContent(rawContent, ext);

      const lines = rawContent.split(/\r\n|\r|\n/).length;
      const chars = rawContent.length;

      // folder path support (when using webkitdirectory)
      const pathLabel = file.webkitRelativePath || file.relativePath || file.name;

      const fileObj = {
        id: ++idCounter,
        name: file.name,
        pathLabel,
        ext,
        sizeBytes: file.size,
        rawContent,
        formattedContent,
        useBeautified: true,
        include: true,
        stats: { lines, chars },
      };

      filesState.push(fileObj);
      render();
    };

    reader.readAsText(file);
  }

  function beautifyContent(content, ext) {
    if (!content) return "";
    if (!beautifyToggle.checked) return content;

    try {
      if (["js", "ts", "jsx", "tsx", "json"].includes(ext)) {
        return window.js_beautify(content, {
          indent_size: 2,
          space_in_empty_paren: true,
        });
      }

      if (["css", "scss", "less"].includes(ext)) {
        return window.css_beautify(content, {
          indent_size: 2,
        });
      }

      if (["html", "htm"].includes(ext)) {
        return window.html_beautify(content, {
          indent_size: 2,
        });
      }

      // For everything else, just return as-is
      return content;
    } catch (err) {
      console.warn("Beautify error for", ext, err);
      return content;
    }
  }

  // ---- RENDERING ----

  function render() {
    filesList.innerHTML = "";

    if (filesState.length === 0) {
      previewHint.textContent = "Files will appear here after upload.";
    } else {
      previewHint.textContent =
        "Review, re-order, and adjust files. Only 'Included' files are exported.";
    }

    let totalLines = 0;
    let totalChars = 0;

    const fontSize = parseInt(fontSizeSelect.value, 10);
    const showLineNumbers = lineNumbersToggle.checked;

    filesState.forEach((file, index) => {
      totalLines += file.stats.lines;
      totalChars += file.stats.chars;

      const card = document.createElement("article");
      card.className = "file-card";

      const header = document.createElement("div");
      header.className = "file-card-header";

      const mainInfo = document.createElement("div");
      mainInfo.className = "file-main-info";

      const fileNameEl = document.createElement("div");
      fileNameEl.className = "file-name";
      fileNameEl.textContent = getFileDisplayLabel(file);

      const badges = document.createElement("div");
      badges.className = "file-badges";

      const extBadge = document.createElement("span");
      extBadge.className = "badge ext";
      extBadge.textContent = file.ext || "txt";

      const linesBadge = document.createElement("span");
      linesBadge.className = "badge badge-lines";
      linesBadge.textContent = `${file.stats.lines} lines`;

      const sizeBadge = document.createElement("span");
      sizeBadge.className = "badge badge-size";
      sizeBadge.textContent = formatBytes(file.sizeBytes);

      badges.appendChild(extBadge);
      badges.appendChild(linesBadge);
      badges.appendChild(sizeBadge);

      mainInfo.appendChild(fileNameEl);
      mainInfo.appendChild(badges);

      const actions = document.createElement("div");
      actions.className = "file-card-actions";

      const includeLabel = document.createElement("label");
      includeLabel.className = "file-toggle";

      const includeCheckbox = document.createElement("input");
      includeCheckbox.type = "checkbox";
      includeCheckbox.checked = file.include;
      includeCheckbox.addEventListener("change", () => {
        file.include = includeCheckbox.checked;
      });

      includeLabel.appendChild(includeCheckbox);
      const includeText = document.createElement("span");
      includeText.textContent = "Include";
      includeLabel.appendChild(includeText);

      const contentToggleBtn = document.createElement("button");
      contentToggleBtn.className = "file-compact-btn";
      contentToggleBtn.textContent = file.useBeautified ? "Beautified" : "Raw";
      contentToggleBtn.title = "Toggle between beautified and raw content";
      contentToggleBtn.addEventListener("click", () => {
        file.useBeautified = !file.useBeautified;
        render();
      });

      const moveUpBtn = document.createElement("button");
      moveUpBtn.className = "file-compact-btn";
      moveUpBtn.textContent = "↑";
      moveUpBtn.title = "Move up";
      moveUpBtn.disabled = index === 0;
      moveUpBtn.addEventListener("click", () => moveFile(index, index - 1));

      const moveDownBtn = document.createElement("button");
      moveDownBtn.className = "file-compact-btn";
      moveDownBtn.textContent = "↓";
      moveDownBtn.title = "Move down";
      moveDownBtn.disabled = index === filesState.length - 1;
      moveDownBtn.addEventListener("click", () => moveFile(index, index + 1));

      const copyBtn = document.createElement("button");
      copyBtn.className = "file-compact-btn";
      copyBtn.textContent = "Copy";
      copyBtn.title = "Copy file content to clipboard";
      copyBtn.addEventListener("click", () => copySingleFile(file));

      actions.appendChild(includeLabel);
      actions.appendChild(contentToggleBtn);
      actions.appendChild(moveUpBtn);
      actions.appendChild(moveDownBtn);
      actions.appendChild(copyBtn);

      header.appendChild(mainInfo);
      header.appendChild(actions);

      const body = document.createElement("div");
      body.className = "file-card-body";

      const content = file.useBeautified ? file.formattedContent : file.rawContent;
      const codeBlock = document.createElement("pre");
      codeBlock.className = "code-block";
      codeBlock.style.fontSize = `${fontSize}px`;

      if (showLineNumbers) {
        codeBlock.classList.add("line-numbers");
        const lines = content.split(/\r\n|\r|\n/);
        lines.forEach((line) => {
          const lineEl = document.createElement("span");
          lineEl.className = "code-line";
          lineEl.textContent = line === "" ? " " : line;
          codeBlock.appendChild(lineEl);
        });
      } else {
        codeBlock.textContent = content;
      }

      body.appendChild(codeBlock);

      card.appendChild(header);
      card.appendChild(body);

      filesList.appendChild(card);
    });

    statsFiles.textContent = filesState.length;
    statsLines.textContent = totalLines;
    statsChars.textContent = totalChars;
  }

  function moveFile(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= filesState.length) return;
    const [removed] = filesState.splice(fromIndex, 1);
    filesState.splice(toIndex, 0, removed);
    render();
  }

  function formatBytes(bytes) {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  }

  // ---- COPY ALL ----

  copyAllBtn.addEventListener("click", () => {
    if (!filesState.length) {
      alert("No files to copy.");
      return;
    }

    const included = filesState.filter((f) => f.include);
    if (!included.length) {
      alert("No files are marked as 'Included'.");
      return;
    }

    const parts = included.map((file) => {
      const displayName = getFileDisplayLabel(file);
      const label = `📄 File: ${displayName}`;
      const separator = "-".repeat(60);
      const content = file.useBeautified ? file.formattedContent : file.rawContent;
      return `${label}\n${separator}\n${content}`;
    });

    const allText = parts.join("\n\n\n");

    navigator.clipboard
      .writeText(allText)
      .then(() => {
        copyAllBtn.textContent = "Copied!";
        setTimeout(() => (copyAllBtn.textContent = "Copy all as text"), 1500);
      })
      .catch(() => {
        alert("Failed to copy to clipboard.");
      });
  });

  function copySingleFile(file) {
    const displayName = getFileDisplayLabel(file);
    const label = `📄 File: ${displayName}`;
    const separator = "-".repeat(60);
    const content = file.useBeautified ? file.formattedContent : file.rawContent;
    const text = `${label}\n${separator}\n${content}`;

    navigator.clipboard
      .writeText(text)
      .then(() => {
        alert(`Copied: ${displayName}`);
      })
      .catch(() => {
        alert("Failed to copy to clipboard.");
      });
  }

  // ---- CLEAR ----

  clearBtn.addEventListener("click", () => {
    if (!filesState.length) return;
    const ok = confirm("Clear all loaded files?");
    if (!ok) return;
    filesState = [];
    render();
  });

  // ---- EXPORT: PDF ----

  exportPdfBtn.addEventListener("click", () => {
    if (!filesState.length) {
      alert("No files to export.");
      return;
    }

    if (!jsPDF) {
      alert("jsPDF not loaded.");
      return;
    }

    const included = filesState.filter((f) => f.include);
    if (!included.length) {
      alert("No files are marked as 'Included'.");
      return;
    }

    const doc = new jsPDF({
      unit: "pt",
      format: "a4",
    });

    const margin = 40;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - margin * 2;

    let y = margin;

    doc.setFont("helvetica", "normal");

    included.forEach((file, idx) => {
      const isFirst = idx === 0;
      if (!isFirst) {
        doc.addPage();
        y = margin;
      }

      // Heading - file label (name or path)
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      const title = `File: ${getFileDisplayLabel(file)}`;
      const wrappedTitle = doc.splitTextToSize(title, contentWidth);
      doc.text(wrappedTitle, margin, y);
      y += 20;

      // Separator
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageWidth - margin, y);
      y += 14;

      // Code text
      doc.setFontSize(9);
      doc.setFont("courier", "normal");

      const content = file.useBeautified ? file.formattedContent : file.rawContent;
      const lines = content.split(/\r\n|\r|\n/);

      lines.forEach((line) => {
        const safeLine = line || " ";
        const splitted = doc.splitTextToSize(safeLine, contentWidth);
        splitted.forEach((segment) => {
          if (y > pageHeight - margin) {
            doc.addPage();
            y = margin;
            doc.setFontSize(9);
            doc.setFont("courier", "normal");
          }
          doc.text(segment, margin, y);
          y += 12;
        });
      });
    });

    doc.save("code-bundle.pdf");
  });

  // ---- EXPORT: TXT ----

  exportTxtBtn.addEventListener("click", () => {
    if (!filesState.length) {
      alert("No files to export.");
      return;
    }

    const included = filesState.filter((f) => f.include);
    if (!included.length) {
      alert("No files are marked as 'Included'.");
      return;
    }

    const parts = included.map((file) => {
      const displayName = getFileDisplayLabel(file);
      const label = `📄 File: ${displayName}`;
      const separator = "-".repeat(60);
      const content = file.useBeautified ? file.formattedContent : file.rawContent;
      return `${label}\n${separator}\n${content}`;
    });

    const allText = parts.join("\n\n\n");

    const blob = new Blob([allText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "code-bundle.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  // ---- EXPORT: DOCX ----

  exportDocxBtn.addEventListener("click", () => {
    if (!filesState.length) {
      alert("No files to export.");
      return;
    }

    const docxLib = window.docx;
    if (!docxLib) {
      alert("DOCX library not loaded. Check the <script> tag for docx in index.html.");
      console.error("window.docx is", window.docx);
      return;
    }

    const { Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak } = docxLib;

    const included = filesState.filter((f) => f.include);
    if (!included.length) {
      alert("No files are marked as 'Included'.");
      return;
    }

    const docParagraphs = [];

    included.forEach((file, idx) => {
      if (idx > 0) {
        docParagraphs.push(new Paragraph({ children: [new PageBreak()] }));
      }

      const displayName = getFileDisplayLabel(file);

      // Heading
      docParagraphs.push(
        new Paragraph({
          text: `File: ${displayName}`,
          heading: HeadingLevel.HEADING_2,
        })
      );

      const content = file.useBeautified ? file.formattedContent : file.rawContent;
      const lines = content.split(/\r\n|\r|\n/);

      lines.forEach((line) => {
        docParagraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line || " ",
                font: "Consolas",
                size: 18, // 9pt
              }),
            ],
          })
        );
      });
    });

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: docParagraphs,
        },
      ],
    });

    Packer.toBlob(doc).then((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "code-bundle.docx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  });

  // ---- OPTION CHANGES ----

  beautifyToggle.addEventListener("change", () => {
    // Re-beautify for each file
    filesState = filesState.map((file) => {
      const formatted = beautifyContent(file.rawContent, file.ext);
      return { ...file, formattedContent: formatted };
    });
    render();
  });

  lineNumbersToggle.addEventListener("change", () => {
    render();
  });

  fontSizeSelect.addEventListener("change", () => {
    render();
  });
});

    // Add loading state for exports
function showLoading(message = "Exporting...") {
  const overlay = document.createElement("div");
  overlay.className = "loading-overlay";
  overlay.id = "loadingOverlay";
  overlay.innerHTML = `
    <div class="loading-spinner"></div>
    <p>${message}</p>
  `;
  document.body.appendChild(overlay);
  overlay.style.display = "flex";
}

function hideLoading() {
  const overlay = document.getElementById("loadingOverlay");
  if (overlay) {
    overlay.style.display = "none";
    setTimeout(() => overlay.remove(), 300);
  }
}

// Wrap export functions with loading states
const originalExportPdf = exportPdfBtn.onclick;
exportPdfBtn.onclick = async function() {
  showLoading("Generating PDF...");
  try {
    await originalExportPdf?.();
  } finally {
    setTimeout(hideLoading, 500);
  }
};

// Add keyboard shortcuts
document.addEventListener("keydown", (e) => {
  // Ctrl/Cmd + E to focus file input
  if ((e.ctrlKey || e.metaKey) && e.key === "e") {
    e.preventDefault();
    fileInput.click();
  }
  
  // Ctrl/Cmd + D to toggle theme
  if ((e.ctrlKey || e.metaKey) && e.key === "d") {
    e.preventDefault();
    themeToggle.click();
  }
  
  // Escape to clear selection
  if (e.key === "Escape") {
    const active = document.activeElement;
    if (active && active.blur) active.blur();
  }
});

// Add file card animation on load
setTimeout(() => {
  document.querySelectorAll(".file-card").forEach((card, i) => {
    card.style.animationDelay = `${i * 50}ms`;
    card.classList.add("fade-in");
  });
}, 100);