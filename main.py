from agent import MedicalReportAgent

if __name__ == "__main__":
    agent = MedicalReportAgent()

    image_path = "sample_data/xray.jpg"
    lab_results = {
        "Hemoglobin": "12 g/dL",
        "WBC": "11000 cells/mcL",
        "Platelets": "250000 /mcL"
    }

    report = agent.generate_report(image_path, lab_results)
    print(report)
