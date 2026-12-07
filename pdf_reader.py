from pypdf import PdfReader

def extract_pdf_text(uploaded_file):
    """Extract selectable text from a text-based PDF."""
    reader = PdfReader(uploaded_file)
    pages = []
    for page in reader.pages:
        pages.append(page.extract_text() or "")
    text = "\n".join(pages).strip()

    if not text:
        raise ValueError(
            "No readable text was found. This may be a scanned/image-only PDF; "
            "basic PDF extraction does not include OCR."
        )
    return text
