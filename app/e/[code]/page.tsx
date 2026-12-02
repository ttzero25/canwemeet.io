import ScheduleApp from "../../schedule-app";

export const dynamic = "force-dynamic";

export default async function EventPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ScheduleApp eventCode={code} />;
}
