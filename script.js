let tasks = [];

const taskInput = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const refreshBtn = document.getElementById("refreshBtn");
const taskList = document.getElementById("taskList");
const search = document.getElementById("search");

addBtn.addEventListener("click", handleAddTask);
refreshBtn.addEventListener("click", refreshTasks);
search.addEventListener("input", debounce(searchTask, 300));

function handleAddTask(){
    const text = taskInput.value.trim();
    if(text === ""){
        showNotification("Enter a task","error");
        return;
    }

    const task = {
        text,
        completed:false,
        timeLeft:60,
        expired:false,
        interval:null
    };

    tasks.push(task);
    taskInput.value="";

    renderTasks();
    startTimer(tasks.length-1);
    saveTasks();

    showNotification("Task added","success");
}

function renderTasks(){
    taskList.innerHTML="";

    tasks.forEach((task,index)=>{
        const div=document.createElement("div");
        div.className="task";

        if(task.expired) div.classList.add("expired");

        const textSpan=document.createElement("span");
        textSpan.innerText=task.text;

        if(task.completed) textSpan.classList.add("completed");

        textSpan.onclick=()=>toggleComplete(index);

        const timerSpan=document.createElement("span");
        timerSpan.className="timer";
        timerSpan.id="timer-"+index;
        timerSpan.innerText = formatTime(task.timeLeft); // MM:SS format

        const delBtn=document.createElement("button");
        delBtn.innerText="Delete";
        delBtn.className="deleteBtn";
        delBtn.onclick=()=>confirmDelete(index);

        div.appendChild(textSpan);
        div.appendChild(timerSpan);
        div.appendChild(delBtn);

        taskList.appendChild(div);
    });
}

function toggleComplete(index){
    const task = tasks[index];
    task.completed = !task.completed;

    if(task.completed){
        clearInterval(task.interval);
        task.interval = null;
    } else {
        if(!task.expired) startTimer(index);
    }

    renderTasks();
    saveTasks();
}

function startTimer(index){
    const task = tasks[index];

    if(task.interval) clearInterval(task.interval);

    task.interval = setInterval(()=>{
        task.timeLeft--;
        updateTimer(index);

        if(task.timeLeft <= 0){
            clearInterval(task.interval);
            task.interval = null;
            task.expired = true;
            renderTasks();
            showNotification("Task expired","warning");
        }
    },1000);
}

function updateTimer(index){
    const timer = document.getElementById("timer-"+index);
    if(timer){
        timer.innerText = formatTime(tasks[index].timeLeft);
    }
}

function formatTime(sec){
    let m = Math.floor(sec/60);
    let s = sec % 60;
    if(m<10) m = "0"+m;
    if(s<10) s = "0"+s;
    return `${m}:${s}`;
}

function searchTask(){
    const val = search.value.toLowerCase();
    const items = taskList.children;

    for(let i=0;i<items.length;i++){
        if(tasks[i].text.toLowerCase().includes(val)){
            items[i].style.display="flex";
        } else {
            items[i].style.display="none";
        }
    }
}

function showNotification(message,type="success"){
    const n=document.createElement("div");
    n.className="notification "+type;
    n.innerText=message;
    document.getElementById("notifications").appendChild(n);
    setTimeout(()=>{
        n.classList.add("fade-out");
        setTimeout(()=>n.remove(),300);
    },3000);
}

function showLoadingOverlay(){
    const overlay = document.createElement("div");
    overlay.id = "overlay";
    overlay.className="overlay";
    overlay.innerText="Loading...";
    document.body.appendChild(overlay);
}

function hideLoadingOverlay(){
    const overlay = document.getElementById("overlay");
    if(overlay) overlay.remove();
}

function saveTasks(){
    const toSave = tasks.map(t => ({
        text: t.text,
        completed: t.completed,
        timeLeft: t.timeLeft,
        expired: t.expired
    }));
    localStorage.setItem("tasks", JSON.stringify(toSave));
}

function loadTasks(){
    const saved = localStorage.getItem("tasks");
    if(!saved) return;

    try {
        const parsed = JSON.parse(saved);
        if(Array.isArray(parsed)){
            tasks = parsed.map(t => ({
                text: t.text,
                completed: !!t.completed,
                timeLeft: typeof t.timeLeft === 'number' ? t.timeLeft : 60,
                expired: !!t.expired,
                interval: null
            }));
            renderTasks();
            tasks.forEach((t,i)=>{
                if(!t.completed && !t.expired){
                    startTimer(i);
                }
            });
        }
    } catch (e){
        console.warn("Failed to load tasks", e);
    }
}

function refreshTasks(){
    refreshBtn.disabled = true;
    showLoadingOverlay();

    setTimeout(()=>{
        tasks.forEach(t=>clearInterval(t.interval));
        renderTasks();
        tasks.forEach((t,i)=>{
            if(!t.completed && !t.expired) startTimer(i);
        });

        hideLoadingOverlay();
        refreshBtn.disabled=false;
        showNotification("Tasks refreshed", "success");
    },2000);
}

function confirmDelete(index){
    const box = document.getElementById("confirmBox");
    box.style.display="block";

    const timeoutId = setTimeout(()=>{
        hideConfirmDialog();
        showNotification("Delete cancelled (timeout)","warning");
    },5000);

    const yesBtn = document.getElementById("confirmYes");
    const noBtn = document.getElementById("confirmNo");

    function yesHandler(){
        clearTimeout(timeoutId);
        deleteTask(index);
        hideConfirmDialog();
        showNotification("Task deleted","success");
        removeListeners();
    }

    function noHandler(){
        clearTimeout(timeoutId);
        hideConfirmDialog();
        removeListeners();
    }

    function removeListeners(){
        yesBtn.removeEventListener("click",yesHandler);
        noBtn.removeEventListener("click",noHandler);
    }

    yesBtn.addEventListener("click",yesHandler);
    noBtn.addEventListener("click",noHandler);
}

function hideConfirmDialog(){
    const box = document.getElementById("confirmBox");
    if(box) box.style.display="none";
}

function deleteTask(index){
    clearInterval(tasks[index].interval);
    tasks.splice(index,1);
    renderTasks();
    tasks.forEach((t,i)=>{
        if(!t.completed && !t.interval) startTimer(i);
    });
    saveTasks();
}

function debounce(func,delay){
    let timeout;
    return function(...args){
        clearTimeout(timeout);
        timeout = setTimeout(()=>func.apply(this,args),delay);
    }
}

loadTasks();