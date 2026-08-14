import TaskList from "@/components/TaskList";

export const metadata = {
  title: "Lista de Tareas",
  description: "Aplicación CRUD de lista de tareas con Next.js y MongoDB",
};

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <main className="py-8">
        <TaskList />
      </main>
    </div>
  );
}
