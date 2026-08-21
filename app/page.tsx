import { listConfigurations, listDefinitions, listPlaytests } from "@/lib/repository";
import { LabApp } from "@/components/lab-app";
import { isRemoteDatabase } from "@/db";
import { getAuthorizedSession } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Home() {
  if (!(await getAuthorizedSession())) {
    redirect("/api/auth/signin?callbackUrl=/");
  }

  const [initialDefinitions, initialConfigurations, initialPlaytests] =
    await Promise.all([
      listDefinitions(true),
      listConfigurations(),
      listPlaytests(),
    ]);

  return (
    <LabApp
      initialDefinitions={initialDefinitions}
      initialConfigurations={initialConfigurations}
      initialPlaytests={initialPlaytests}
      storageMode={isRemoteDatabase ? "Turso · durable" : "SQLite · local"}
    />
  );
}
