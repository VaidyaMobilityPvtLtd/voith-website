import type { PeoplePageContent } from "@/lib/cms-types";
import { getEmployees } from "@/lib/employees";
import PageShell from "./PageShell";
import PeopleView from "./PeopleView";

type Props = { page: PeoplePageContent; foundedYear: number };

export default async function PeoplePageView({ page, foundedYear }: Props) {
  const employees = await getEmployees();

  return (
    <PageShell theme="people" hero={page.hero} foundedYear={foundedYear}>
      <PeopleView
        founderEyebrow={page.founderEyebrow}
        founder={page.founder}
        managementHeading={page.managementHeading}
        management={page.management}
        familyHeading={page.familyHeading}
        familyLead={page.familyLead}
        voithFamily={page.familyTeams}
        voithFamilyStats={page.familyStats}
        employees={employees}
      />
    </PageShell>
  );
}
