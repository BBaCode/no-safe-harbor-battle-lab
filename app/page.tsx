import { listConfigurations, listDefinitions, listPlaytests } from "@/lib/repository";
import { LabApp } from "@/components/lab-app";
import { isRemoteDatabase } from "@/db";
export const dynamic = "force-dynamic";
export default async function Home() {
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
