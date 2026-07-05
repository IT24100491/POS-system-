from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from typing import Any, Optional
from datetime import datetime
import io

from app.api.deps import get_report_service, get_current_active_admin
from app.services.report import ReportService
from app.models.user import User
from app.schemas.reports import DashboardStatsOut

router = APIRouter()

@router.get("/stats", response_model=DashboardStatsOut)
async def get_dashboard_stats(
    current_user: User = Depends(get_current_active_admin),
    report_service: ReportService = Depends(get_report_service)
) -> Any:
    return await report_service.get_dashboard_stats()

@router.get("/chart")
async def get_sales_chart(
    range_type: str = Query("daily", pattern="^(daily|weekly|monthly)$"),
    current_user: User = Depends(get_current_active_admin),
    report_service: ReportService = Depends(get_report_service)
) -> Any:
    return await report_service.get_sales_history_chart(range_type=range_type)

@router.get("/export/csv")
async def export_csv(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    current_user: User = Depends(get_current_active_admin),
    report_service: ReportService = Depends(get_report_service)
) -> Any:
    orders = await report_service.get_sales_history_list(start_date=start_date, end_date=end_date)
    csv_data = await report_service.export_sales_csv(orders)
    
    response = StreamingResponse(io.StringIO(csv_data), media_type="text/csv")
    response.headers["Content-Disposition"] = "attachment; filename=sales_report.csv"
    return response

@router.get("/export/excel")
async def export_excel(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    current_user: User = Depends(get_current_active_admin),
    report_service: ReportService = Depends(get_report_service)
) -> Any:
    orders = await report_service.get_sales_history_list(start_date=start_date, end_date=end_date)
    excel_bytes = await report_service.export_sales_excel(orders)
    
    response = StreamingResponse(io.BytesIO(excel_bytes), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    response.headers["Content-Disposition"] = "attachment; filename=sales_report.xlsx"
    return response
