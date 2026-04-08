from vision import analyze_image
from nlp import generate_text

class MedicalReportAgent:
    def generate_report(self, image_path, lab_results):
        findings = analyze_image(image_path)
        report = generate_text(findings, lab_results)
        return report
