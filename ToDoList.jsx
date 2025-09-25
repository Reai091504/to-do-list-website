import React, { useEffect, useMemo, useState } from 'react'

function ToDoList(){

    const [tasks, setTasks] = useState([]);
    const [newTask, setNewTask] = useState("");
    const [lastAddedId, setLastAddedId] = useState(null);
    const [showHistory, setShowHistory] = useState(false);

    // Load from localStorage on mount
    useEffect(() => {
        try {
            const raw = localStorage.getItem('tasks');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) setTasks(parsed);
            }
        } catch {}
    }, []);

    // Persist to localStorage on changes
    useEffect(() => {
        try {
            localStorage.setItem('tasks', JSON.stringify(tasks));
        } catch {}
    }, [tasks]);

    function todayKey(date = new Date()){
        const d = new Date(date);
        d.setHours(0,0,0,0);
        return d.getTime();
    }

    function isToday(d){
        const t0 = todayKey();
        const t = todayKey(d);
        return t === t0;
    }

    function isYesterday(d){
        const t0 = todayKey();
        const y = new Date(t0 - 24*60*60*1000);
        return todayKey(d) === y.getTime();
    }

    function handleInputChange(event){
        setNewTask(event.target.value);
    }

    function addTask(){
        const text = newTask.trim();
        if(text !== ""){
            const task = {
                id: Date.now(),
                text,
                completed: false,
                createdAt: new Date().toISOString(),
            };
            setTasks(t => [...t, task]);
            setNewTask("");
            setLastAddedId(task.id);
        }
    }

    function toggleTask(id){
        setTasks(prev => prev.map(t => t.id === id ? {...t, completed: !t.completed} : t));
    }

    // Movement works on the currently visible list (active tasks view)
    function getVisibleIds(){
        return tasks.filter(t => !t.completed).map(t => t.id);
    }
    function swapByIds(idA, idB){
        const a = tasks.findIndex(t => t.id === idA);
        const b = tasks.findIndex(t => t.id === idB);
        if (a === -1 || b === -1) return;
        const updated = [...tasks];
        [updated[a], updated[b]] = [updated[b], updated[a]];
        setTasks(updated);
    }
    function moveVisibleUp(id){
        const ids = getVisibleIds();
        const pos = ids.indexOf(id);
        if (pos > 0) swapByIds(ids[pos], ids[pos-1]);
    }
    function moveVisibleDown(id){
        const ids = getVisibleIds();
        const pos = ids.indexOf(id);
        if (pos !== -1 && pos < ids.length - 1) swapByIds(ids[pos], ids[pos+1]);
    }

    // Group tasks by day and compute ordered sections
    const sections = useMemo(() => {
        const byDay = new Map(); // key: day timestamp (midnight), value: tasks[]
        for (const t of tasks) {
            const key = todayKey(t.createdAt);
            if (!byDay.has(key)) byDay.set(key, []);
            byDay.get(key).push(t);
        }
        // Sort days descending (newest first)
        const orderedDays = Array.from(byDay.keys()).sort((a, b) => b - a);
        return orderedDays.map((k) => {
            const date = new Date(Number(k));
            const title = isToday(date)
                ? 'Today'
                : isYesterday(date)
                ? 'Yesterday'
                : date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' });
            // Keep original order in the main list so reorders are visible in history too
            const list = byDay.get(k).slice();
            return { key: k, title, list };
        });
    }, [tasks]);

    function formatTime(iso){
        try {
            const d = new Date(iso);
            return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch { return ''; }
    }

    // After a new task is added, scroll it into view smoothly
    useEffect(() => {
        if (lastAddedId != null) {
            const el = document.getElementById(`task-${lastAddedId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }
    }, [lastAddedId]);

    return(
    <div className="to-do-list">

        <h1>To-Do-List</h1>

        <div className="toolbar">
            <input
                type="text"
                placeholder="Enter a task..."
                value={newTask}
                onChange={handleInputChange}
                onKeyDown={(e) => { if (e.key === 'Enter') addTask(); }}
            />
            <button
                className="add-button"
                onClick={addTask}>
                Add
            </button>
            <button
                className="history-button"
                onClick={() => setShowHistory(v => !v)}
            >
                {showHistory ? 'Hide History' : 'Show History'}
            </button>
        </div>
        {showHistory ? (
            sections.map(section => {
                const completedOnly = section.list.filter(t => t.completed);
                if (completedOnly.length === 0) return null;
                return (
                    <div key={section.key}>
                        <h2 className="section-title">{section.title}</h2>
                        <ol>
                            {completedOnly.map((task) => (
                                <li key={task.id} className="item" id={`task-${task.id}`}>
                                    <span className={`text ${task.completed ? 'completed' : ''}`}>{task.text}</span>
                                    <span className="timestamp">{formatTime(task.createdAt)}</span>
                                    <button
                                        className="toggle-button"
                                        onClick={() => toggleTask(task.id)}>
                                        {task.completed ? 'Undo' : 'Done'}
                                    </button>
                                </li>
                            ))}
                        </ol>
                    </div>
                );
            })
        ) : (
            (() => {
                const active = tasks.filter(t => !t.completed);
                return (
                    <div>
                        <h2 className="section-title">Tasks</h2>
                        <ol>
                            {active.map(task => (
                                <li key={task.id} className="item" id={`task-${task.id}`}>
                                    <span className={`text ${task.completed ? 'completed' : ''}`}>{task.text}</span>
                                    <span className="timestamp">{formatTime(task.createdAt)}</span>
                                    <button
                                        className="toggle-button"
                                        onClick={() => toggleTask(task.id)}>
                                        {task.completed ? 'Undo' : 'Done'}
                                    </button>
                                    <button
                                        className="move-button"
                                        onClick={() => moveVisibleUp(task.id)}>
                                        ☝
                                    </button>
                                    <button
                                        className="move-button"
                                        onClick={() => moveVisibleDown(task.id)}>
                                        👇
                                    </button>
                                </li>
                            ))}
                        </ol>
                        {active.length === 0 && (
                            <p className="empty">No active tasks. Add one above or open History.</p>
                        )}
                    </div>
                );
            })()
        )}
    </div>
    );
}
export default ToDoList