def generate_text(findings, lab_results):
    report = "===== Medical Report =====\n"

    report += "\n--- Findings ---\n"
    for obs in findings["observations"]:
        report += f"- {obs}\n"

    report += "\n--- Lab Results ---\n"
    for key, value in lab_results.items():
        report += f"{key}: {value}\n"

    report += "\n--- Interpretation ---\n"
    report += "Possible mild infection. Clinical correlation advised.\n"

    report += "\n--- Recommendation ---\n"
    report += "Consult physician. Follow-up imaging if necessary.\n"

    return report
