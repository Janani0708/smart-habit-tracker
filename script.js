let habits = JSON.parse(localStorage.getItem("habits")) || [];
let theme = localStorage.getItem("theme");
if(theme)
    document.documentElement.setAttribute("data-theme", theme);
habits.forEach((habit) => {
    let newItem = document.createElement("li");
   newItem.innerHTML = `
                        <span>${habit.name}</span>
                        <div class="btn-group">
                            <button class="completeBtn" data-id="${habit.id}">✅ Complete</button>
                            <button class="deleteBtn" data-id="${habit.id}">🗑️ Delete</button>
                        </div>
                    `;
    if(habit.completed)
        newItem.style.textDecoration = "line-through";
    let deleteBtn = newItem.querySelector(".deleteBtn");
    deleteBtn.addEventListener("click", () => {
        newItem.remove();
        habits = habits.filter((h) => h.id !== habit.id);
        localStorage.setItem("habits", JSON.stringify(habits));
    });

    let completeBtn = newItem.querySelector(".completeBtn");
    completeBtn.addEventListener("click", () => {
        newItem.style.textDecoration = "line-through";
        habits = habits.map((h) => { 
            if(h.id === habit.id)
            {
                h.completed = true;
            }
            return h;
        })
        localStorage.setItem("habits", JSON.stringify(habits));
    });
    document.getElementById("habitList").appendChild(newItem);
});

document.getElementById("addBtn").addEventListener("click", () => 
    {
        let inputVal = document.getElementById("habitInput").value;
        if(!inputVal)
        {
            document.getElementById("error").innerHTML = "Please enter a task";
        }
        else
        {
            let newItem = document.createElement("li");
            let habitObj = {
            id: Date.now(),
            name: inputVal,
            completed: false,
            streak: 0
            };
            newItem.innerHTML = `
                                    <span>${habitObj.name}</span>
                                    <div class="btn-group">
                                        <button class="completeBtn" data-id="${habitObj.id}">✅ Complete</button>
                                        <button class="deleteBtn" data-id="${habitObj.id}">🗑️ Delete</button>
                                    </div>
                                `;
            let deleteBtn = newItem.querySelector(".deleteBtn");
            deleteBtn.addEventListener("click", () => {
                newItem.remove();
                habits = habits.filter((h) => h.id !== habitObj.id);
                localStorage.setItem("habits", JSON.stringify(habits));
            }); 

            let completeBtn = newItem.querySelector(".completeBtn");
            completeBtn.addEventListener("click", () => {
                newItem.style.textDecoration = "line-through";
                habits = habits.map((h) => {
                    if(h.id === habitObj.id)
                    {
                        h.completed = true;
                    }
                    return h;
                })
                localStorage.setItem("habits", JSON.stringify(habits));
            });
            document.getElementById("error").innerHTML = "";
            document.getElementById("habitList").appendChild(newItem);
            habits.push(habitObj);
            document.getElementById("habitInput").value = "";
            localStorage.setItem("habits", JSON.stringify(habits));
        }
    }
);

document.getElementById("themeToggle").addEventListener("click", () => {
    let currentTheme = document.documentElement.getAttribute("data-theme");

    if(currentTheme === "dark")
    {
        document.documentElement.setAttribute("data-theme", "light");
        document.getElementById("themeToggle").innerHTML = "🌙 Dark Mode";
        localStorage.setItem("theme", "light");
    }
    else
    {
        document.documentElement.setAttribute("data-theme", "dark");
        document.getElementById("themeToggle").innerHTML = "🌙 Light Mode";
        localStorage.setItem("theme", "dark");
    }
});