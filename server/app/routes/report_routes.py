from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.schemas.report_schema import ReportResponse
from app.services.case.case_service import get_case
from app.services.report.report_generator import (
    REPORT_DIR,
    generate_report,
)


router = APIRouter(
    prefix="/reports"
)


@router.post(
    "/{case_id}",
    response_model=ReportResponse,
)
def create_report(
    case_id: str,
):

    case = get_case(
        case_id
    )

    if not case:
        raise HTTPException(
            status_code=404,
            detail="Case not found.",
        )

    filename = (
        case.get("analysis", {})
        .get("source_filename")
        or "email.eml"
    )

    try:

        report_path = generate_report(
            case_id=case_id,
            analysis=case.get(
                "analysis",
                {},
            ),
            filename=filename,
        )

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=(
                f"Report generation failed: {exc}"
            ),
        ) from exc

    return {
        "success": True,
        "case_id": case_id,
        "filename": filename,
        "report_path": report_path,
        "message": "Forensic report generated successfully.",
    }


@router.get("/{case_id}/download")
def download_report(case_id: str):
    if not case_id or "/" in case_id or "\\" in case_id or ".." in case_id:
        raise HTTPException(status_code=400, detail="Invalid case ID.")

    report_path = (REPORT_DIR / f"{case_id}_forensic_report.pdf").resolve()
    if report_path.parent != REPORT_DIR.resolve() or not report_path.is_file():
        raise HTTPException(status_code=404, detail="Report not found. Generate it first.")

    return FileResponse(
        path=str(report_path),
        media_type="application/pdf",
        filename=report_path.name,
    )