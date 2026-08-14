"use client";

import { useEffect, useState } from "react";

interface Task {
  _id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export default function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    if (editingId) {
      const task = tasks.find(t => t._id === editingId);
      if (task) {
        setEditTitle(task.title);
      }
    }
  }, [editingId, tasks]);

  async function fetchTasks() {
    try {
      setLoading(true);
      const response = await fetch("/api/tasks");
      const data = await response.json();
      setTasks(data);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    } finally {
      setLoading(false);
    }
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!inputValue.trim()) return;

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: inputValue }),
      });

      if (response.ok) {
        const newTask = await response.json();
        setTasks([...tasks, newTask]);
        setInputValue("");
      }
    } catch (error) {
      console.error("Error creating task:", error);
    }
  }

  async function toggleTask(id: string, completed: boolean) {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !completed }),
      });

      if (response.ok) {
        const updatedTask = await response.json();
        setTasks((currentTasks) =>
          currentTasks.map((t) =>
            String(t._id) === String(updatedTask._id) ? updatedTask : t
          )
        );
      }
    } catch (error) {
      console.error("Error toggling task:", error);
    }
  }

  async function deleteTask(id: string) {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setTasks(tasks.filter((t) => t._id !== id));
      }
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  }

  async function saveEdit() {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setEditingId(null);
      setEditTitle("");
      return;
    }

    if (!editingId) return;

    try {
      const response = await fetch(`/api/tasks/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmedTitle }),
      });

      if (response.ok) {
        const updatedTask = await response.json();
        setTasks((currentTasks) =>
          currentTasks.map((t) =>
            String(t._id) === String(updatedTask._id) ? updatedTask : t
          )
        );
        setEditingId(null);
        setEditTitle("");
      }
    } catch (error) {
      console.error("Error updating task:", error);
    }
  }

  function startEdit(task: Task) {
    setEditingId(task._id);
  }

  if (loading) {
    return <div className="text-center text-gray-500">Cargando tareas...</div>;
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          Lista de Tareas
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
                  onChange={() => toggleTask(task._id, task.completed)}
                  className="w-5 h-5 text-blue-500 cursor-pointer"
                />
                {editingId === task._id ? (
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onBlur={() => saveEdit()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        saveEdit();
                      }
                      if (e.key === "Escape") {
                        setEditingId(null);
                        setEditTitle("");
                      }
                    }}
                    autoFocus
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
          Total: {tasks.length} | Completadas: {tasks.filter((t) => t.completed).length}
        </div>
      </div>
    </div>
  );
}
