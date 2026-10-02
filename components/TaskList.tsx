"use client";

import { useEffect, useState } from "react";

interface Task {
  _id: string;
  title: string;
  completed: boolean;
  createdAt?: string;
}

export default function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      try {
        const response = await fetch("/api/tasks", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("No se pudieron cargar las tareas");
        }

        const data: Task[] = await response.json();

        if (!controller.signal.aborted) {
          setTasks(data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadError(
            "No se pudieron cargar las tareas. Comprueba la conexión e inténtalo de nuevo."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadTasks();

    return () => controller.abort();
  }, []);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();

    const title = inputValue.trim();
    if (!title) return;

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title }),
      });

      if (!response.ok) {
        throw new Error("No se pudo crear la tarea");
      }

      const newTask = await response.json();

      setTasks((currentTasks) => [...currentTasks, newTask]);
      setInputValue("");
    } catch (error) {
      console.error("Error creating task:", error);
    }
  }

  async function toggleTask(task: Task) {
    try {
      const response = await fetch(`/api/tasks/${task._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          completed: !task.completed,
        }),
      });

      if (!response.ok) {
        throw new Error("No se pudo actualizar la tarea");
      }

      const updatedTask = await response.json();

      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          String(currentTask._id) === String(updatedTask._id)
            ? updatedTask
            : currentTask
        )
      );
    } catch (error) {
      console.error("Error toggling task:", error);
    }
  }

  async function deleteTask(id: string) {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("No se pudo eliminar la tarea");
      }

      setTasks((currentTasks) =>
        currentTasks.filter(
          (task) => String(task._id) !== String(id)
        )
      );
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  }

  function startEdit(task: Task) {
    setEditingId(task._id);
    setEditTitle(task.title);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTitle("");
  }

  async function saveEdit(task: Task) {
    if (savingEdit) return;

    const trimmedTitle = editTitle.trim();

    if (!trimmedTitle) {
      cancelEdit();
      return;
    }

    if (trimmedTitle === task.title) {
      cancelEdit();
      return;
    }

    try {
      setSavingEdit(true);

      const response = await fetch(`/api/tasks/${task._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: trimmedTitle,
        }),
      });

      if (!response.ok) {
        throw new Error("No se pudo editar la tarea");
      }

      const updatedTask = await response.json();

      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          String(currentTask._id) === String(updatedTask._id)
            ? updatedTask
            : currentTask
        )
      );

      setEditingId(null);
      setEditTitle("");
    } catch (error) {
      console.error("Error updating task:", error);
    } finally {
      setSavingEdit(false);
    }
  }

  if (loading) {
    return (
      <div className="text-center text-gray-500">
        Cargando tareas...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <p role="alert" className="mb-4 text-red-700">
          {loadError}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-blue-700 px-4 py-2 text-white hover:bg-blue-800"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          Lista de Tareas — CLAUDE
        </h1>

        <form onSubmit={createTask} className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Agregar una nueva tarea..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              type="submit"
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium transition"
            >
              Agregar
            </button>
          </div>
        </form>

        {tasks.length === 0 ? (
          <p className="text-center text-gray-400 py-8">
            No hay tareas aún. ¡Crea una para comenzar!
          </p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li
                key={task._id}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => toggleTask(task)}
                  className="w-5 h-5 text-blue-500 cursor-pointer"
                />

                {editingId === task._id ? (
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onBlur={() => saveEdit(task)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        saveEdit(task);
                      }

                      if (e.key === "Escape") {
                        e.preventDefault();
                        cancelEdit();
                      }
                    }}
                    autoFocus
                    disabled={savingEdit}
                    className="flex-1 px-2 py-1 border border-blue-500 rounded focus:outline-none text-gray-900 bg-white"
                  />
                ) : (
                  <span
                    className={`flex-1 cursor-pointer text-lg ${
                      task.completed
                        ? "line-through text-gray-400"
                        : "text-gray-800"
                    }`}
                    onClick={() => startEdit(task)}
                  >
                    {task.title}
                  </span>
                )}

                <button
                  onClick={() => deleteTask(task._id)}
                  className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm font-medium transition"
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 text-sm text-gray-500">
          Total: {tasks.length} | Completadas:{" "}
          {tasks.filter((task) => task.completed).length}
        </div>
      </div>
    </div>
  );
}