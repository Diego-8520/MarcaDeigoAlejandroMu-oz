import { ContentCalendarView } from "@/components/content/content-calendar";
import { todayInBogota } from "@/lib/content/rules";
import { getContentCalendar } from "@/lib/data/content-queries";

export const dynamic = "force-dynamic";

export default async function CalendarioPage() {
  return <ContentCalendarView data={await getContentCalendar()} today={todayInBogota()} />;
}
