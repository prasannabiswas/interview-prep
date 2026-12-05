# 1\. Front-end MCQ answers

## JavaScript

| Topic | Answer |
| ----- | ----- |
| Output-based questions | Execute synchronous code first, then Promise/microtasks, then `setTimeout`/macrotasks. |
| `var`, `let`, `const` | `var` is function-scoped. `let` and `const` are block-scoped. `const` cannot be reassigned. |
| Hoisting | Declarations are moved to the top. `var` becomes `undefined`; `let`/`const` are in temporal dead zone. |
| Closures | Inner function remembers variables from its outer function even after outer function ends. |
| Promises | Used for async operations. Has states: pending, fulfilled, rejected. |
| `async/await` | Cleaner way to handle Promises. `async` returns a Promise, `await` waits for Promise result. |
| Event loop | Manages async code. Sync code runs first, then microtasks, then macrotasks. |
| `this` keyword | In normal functions, `this` depends on caller. In arrow functions, `this` comes from surrounding scope. |
| `map` | Returns a new array by transforming each element. |
| `filter` | Returns a new array with elements that pass a condition. |
| `reduce` | Reduces array to a single value. |
| Shallow copy | Copies only first level. Nested objects still share reference. |
| Deep copy | Copies all nested levels. |
| Debounce | Runs function after user stops triggering it for a delay. |
| Throttle | Runs function at most once in a fixed time interval. |

Example:

setTimeout(() \=\> console.log("A"), 0);  
Promise.resolve().then(() \=\> console.log("B"));  
console.log("C");

Output:

C  
B  
A  
---

## HTML

| Topic | Answer |
| ----- | ----- |
| Semantic tags | Tags with meaning: `header`, `footer`, `nav`, `main`, `section`, `article`. |
| Forms | Used to collect user input using `form`, `input`, `label`, `textarea`, `select`, `button`. |
| Accessibility | Making UI usable for all users, including keyboard and screen-reader users. |
| `localStorage` | Stores data permanently until manually cleared. |
| `sessionStorage` | Stores data only for current tab/session. |
| Cookies | Small data sent with HTTP requests, often used for auth/session. |
| `async` script | Downloads in parallel and executes immediately after download. Order not guaranteed. |
| `defer` script | Downloads in parallel but executes after HTML parsing. Order preserved. |

---

## CSS

| Topic | Answer |
| ----- | ----- |
| Box model | Content \+ padding \+ border \+ margin. |
| Flexbox | One-dimensional layout: row or column. |
| Grid | Two-dimensional layout: rows and columns. |
| Positioning | `static`, `relative`, `absolute`, `fixed`, `sticky`. |
| Specificity | Priority: inline style \> ID \> class \> element. |
| Responsive design | UI adapts to different screen sizes. |
| Media queries | Apply CSS based on screen width/device. |
| z-index | Controls stacking order of positioned elements. |

Example center div:

.parent {  
 display: flex;  
 justify-content: center;  
 align-items: center;  
}  
---

## React / Front-end Framework

| Topic | Answer |
| ----- | ----- |
| Components | Reusable UI blocks. |
| Props | Data passed from parent to child. Read-only. |
| State | Internal component data that can change. |
| `useState` | Adds state in functional components. |
| `useEffect` | Runs side effects like API calls, timers, subscriptions. |
| `useMemo` | Memoizes expensive calculated values. |
| `useCallback` | Memoizes function references. |
| `useRef` | Stores mutable value without causing re-render. Also used for DOM access. |
| Controlled component | Input value is controlled by React state. |
| Uncontrolled component | Input value is handled by DOM itself. |
| React keys | Help React identify list items efficiently. |
| API calls | Usually done inside `useEffect`. |
| Conditional rendering | Render UI based on condition using ternary, `&&`, or `if`. |
| Form handling | Use state and `onChange`. |
| Basic testing | Use Jest and React Testing Library. |

Example:

useEffect(() \=\> {  
 fetchUsers();  
}, \[\]);

This runs once when component mounts.

---

# 2\. C++ code for DSA coding questions

\#include \<bits/stdc++.h\>  
using namespace std;

// 1\. Reverse a string  
string reverseString(string s) {  
   int left \= 0, right \= s.size() \- 1;

   while (left \< right) {  
       swap(s\[left\], s\[right\]);  
       left++;  
       right--;  
   }

   return s;  
}

// 2\. Check palindrome  
bool isPalindrome(string s) {  
   int left \= 0, right \= s.size() \- 1;

   while (left \< right) {  
       if (s\[left\] \!= s\[right\]) {  
           return false;  
       }

       left++;  
       right--;  
   }

   return true;  
}

// 3\. Fibonacci series  
vector\<long long\> fibonacci(int n) {  
   vector\<long long\> result;

   if (n \<= 0\) return result;

   result.push\_back(0);

   if (n \== 1\) return result;

   result.push\_back(1);

   for (int i \= 2; i \< n; i++) {  
       result.push\_back(result\[i \- 1\] \+ result\[i \- 2\]);  
   }

   return result;  
}

// 4\. Factorial  
long long factorial(int n) {  
   if (n \< 0\) return \-1;

   long long ans \= 1;

   for (int i \= 2; i \<= n; i++) {  
       ans \*= i;  
   }

   return ans;  
}

// 5\. Find second largest distinct number  
int secondLargest(vector\<int\>& arr) {  
   int largest \= INT\_MIN;  
   int second \= INT\_MIN;

   for (int num : arr) {  
       if (num \> largest) {  
           second \= largest;  
           largest \= num;  
       } else if (num \> second && num \< largest) {  
           second \= num;  
       }  
   }

   if (second \== INT\_MIN) return \-1;  
   return second;  
}

// 6\. Remove duplicates from array  
vector\<int\> removeDuplicates(vector\<int\>& arr) {  
   unordered\_set\<int\> seen;  
   vector\<int\> result;

   for (int num : arr) {  
       if (seen.find(num) \== seen.end()) {  
           seen.insert(num);  
           result.push\_back(num);  
       }  
   }

   return result;  
}

// 7\. Count frequency of characters  
unordered\_map\<char, int\> characterFrequency(string s) {  
   unordered\_map\<char, int\> freq;

   for (char c : s) {  
       freq\[c\]++;  
   }

   return freq;  
}

// 8\. First non-repeating character  
char firstNonRepeatingChar(string s) {  
   unordered\_map\<char, int\> freq;

   for (char c : s) {  
       freq\[c\]++;  
   }

   for (char c : s) {  
       if (freq\[c\] \== 1\) {  
           return c;  
       }  
   }

   return '\#';  
}

// 9\. Merge two sorted arrays  
vector\<int\> mergeSortedArrays(vector\<int\>& a, vector\<int\>& b) {  
   vector\<int\> result;  
   int i \= 0, j \= 0;

   while (i \< a.size() && j \< b.size()) {  
       if (a\[i\] \<= b\[j\]) {  
           result.push\_back(a\[i\]);  
           i++;  
       } else {  
           result.push\_back(b\[j\]);  
           j++;  
       }  
   }

   while (i \< a.size()) {  
       result.push\_back(a\[i\]);  
       i++;  
   }

   while (j \< b.size()) {  
       result.push\_back(b\[j\]);  
       j++;  
   }

   return result;  
}

// 10\. Two Sum  
vector\<int\> twoSum(vector\<int\>& nums, int target) {  
   unordered\_map\<int, int\> mp;

   for (int i \= 0; i \< nums.size(); i++) {  
       int required \= target \- nums\[i\];

       if (mp.find(required) \!= mp.end()) {  
           return {mp\[required\], i};  
       }

       mp\[nums\[i\]\] \= i;  
   }

   return {-1, \-1};  
}

// 11\. Valid parentheses  
bool isValidParentheses(string s) {  
   stack\<char\> st;

   for (char c : s) {  
       if (c \== '(' \|\| c \== '{' \|\| c \== '\[') {  
           st.push(c);  
       } else {  
           if (st.empty()) return false;

           char top \= st.top();  
           st.pop();

           if (c \== ')' && top \!= '(') return false;  
           if (c \== '}' && top \!= '{') return false;  
           if (c \== '\]' && top \!= '\[') return false;  
       }  
   }

   return st.empty();  
}

// 12\. Flatten nested vector  
vector\<int\> flattenVector(vector\<vector\<int\>\>& arr) {  
   vector\<int\> result;

   for (auto& row : arr) {  
       for (int num : row) {  
           result.push\_back(num);  
       }  
   }

   return result;  
}

// 13\. Sort array of objects  
struct Student {  
   string name;  
   int marks;  
};

void sortStudentsByMarks(vector\<Student\>& students) {  
   sort(students.begin(), students.end(), \[\](Student& a, Student& b) {  
       return a.marks \> b.marks;  
   });  
}

// 14\. Filter/search list of users  
struct User {  
   string name;  
   int age;  
};

vector\<User\> searchUsersByName(vector\<User\>& users, string keyword) {  
   vector\<User\> result;

   for (User user : users) {  
       if (user.name.find(keyword) \!= string::npos) {  
           result.push\_back(user);  
       }  
   }

   return result;  
}

int main() {  
   string s \= "madam";

   cout \<\< "Reverse: " \<\< reverseString(s) \<\< endl;  
   cout \<\< "Is Palindrome: " \<\< isPalindrome(s) \<\< endl;

   vector\<int\> arr \= {1, 2, 3, 2, 5, 5, 4};

   cout \<\< "Second Largest: " \<\< secondLargest(arr) \<\< endl;

   vector\<int\> uniqueArr \= removeDuplicates(arr);

   cout \<\< "After removing duplicates: ";  
   for (int x : uniqueArr) {  
       cout \<\< x \<\< " ";  
   }  
   cout \<\< endl;

   vector\<int\> nums \= {2, 7, 11, 15};  
   vector\<int\> ans \= twoSum(nums, 9);

   cout \<\< "Two Sum Indexes: " \<\< ans\[0\] \<\< " " \<\< ans\[1\] \<\< endl;

   cout \<\< "Valid Parentheses: " \<\< isValidParentheses("{\[()\]}") \<\< endl;

   return 0;  
}  
---

# 3\. Debounce in TypeScript

Debounce is used when you want to run a function **only after the user stops triggering it**.

Best example: search input.

function debounce\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 delay: number  
) {  
 let timer: ReturnType\<typeof setTimeout\>;

 return function (...args: Parameters\<T\>) {  
   clearTimeout(timer);

   timer \= setTimeout(() \=\> {  
     fn(...args);  
   }, delay);  
 };  
}

// Example usage  
function searchApi(query: string): void {  
 console.log("Searching for:", query);  
}

const debouncedSearch \= debounce(searchApi, 500);

debouncedSearch("r");  
debouncedSearch("re");  
debouncedSearch("rea");  
debouncedSearch("react");

Only the final call runs after 500ms.

---

# 4\. Throttle in TypeScript

Throttle is used when you want a function to run **at most once in a fixed time interval**.

Best example: scroll or resize event.

function throttle\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 limit: number  
) {  
 let inThrottle \= false;

 return function (...args: Parameters\<T\>) {  
   if (\!inThrottle) {  
     fn(...args);  
     inThrottle \= true;

     setTimeout(() \=\> {  
       inThrottle \= false;  
     }, limit);  
   }  
 };  
}

// Example usage  
function handleScroll(): void {  
 console.log("Scroll event handled");  
}

const throttledScroll \= throttle(handleScroll, 1000);

window.addEventListener("scroll", throttledScroll);

This runs `handleScroll` at most once every 1000ms.

---

# 5\. Fetch API and transform data in TypeScript

Example: Fetch users from API and transform the response into a cleaner format.

type ApiUser \= {  
 id: number;  
 name: string;  
 email: string;  
 username: string;  
 address: {  
   city: string;  
 };  
};

type User \= {  
 id: number;  
 fullName: string;  
 email: string;  
 city: string;  
};

async function fetchAndTransformUsers(): Promise\<User\[\]\> {  
 try {  
   const response \= await fetch("https\://jsonplaceholder.typicode.com/users");

   if (\!response.ok) {  
     throw new Error(\`HTTP error: \${response.status}\`);  
   }

   const data: ApiUser\[\] \= await response.json();

   const transformedUsers: User\[\] \= data.map((user) \=\> {  
     return {  
       id: user.id,  
       fullName: user.name,  
       email: user.email,  
       city: user.address.city,  
     };  
   });

   return transformedUsers;  
 } catch (error) {  
   console.error("Failed to fetch users:", error);  
   return \[\];  
 }  
}

// Example usage  
fetchAndTransformUsers().then((users) \=\> {  
 console.log(users);  
});  
---

# 6\. Filter/search list of users in TypeScript

This may appear in a front-end coding test.

type User \= {  
 id: number;  
 name: string;  
 email: string;  
};

function searchUsers(users: User\[\], keyword: string): User\[\] {  
 const lowerKeyword \= keyword.toLowerCase();

 return users.filter((user) \=\> {  
   return (  
     user.name.toLowerCase().includes(lowerKeyword) \|\|  
     user.email.toLowerCase().includes(lowerKeyword)  
   );  
 });  
}

const users: User\[\] \= \[  
 { id: 1, name: "Rahul Sharma", email: "rahul@example.com" },  
 { id: 2, name: "Priya Mehta", email: "priya@example.com" },  
 { id: 3, name: "Amit Verma", email: "amit@example.com" },  
\];

console.log(searchUsers(users, "priya"));  
---

# 7\. Small React component in TypeScript

This type of question is possible for a front-end role.

import { useState } from "react";

type User \= {  
 id: number;  
 name: string;  
 email: string;  
};

const users: User\[\] \= \[  
 { id: 1, name: "Rahul Sharma", email: "rahul@example.com" },  
 { id: 2, name: "Priya Mehta", email: "priya@example.com" },  
 { id: 3, name: "Amit Verma", email: "amit@example.com" },  
\];

export default function UserSearch() {  
 const \[search, setSearch\] \= useState\<string\>("");

 const filteredUsers \= users.filter((user) \=\>  
   user.name.toLowerCase().includes(search.toLowerCase())  
 );

 return (  
   \<div\>  
     \<input  
       type="text"  
       placeholder="Search user"  
       value={search}  
       onChange={(e) \=\> setSearch(e.target.value)}  
     /\>

     \<ul\>  
       {filteredUsers.map((user) \=\> (  
         \<li key={user.id}\>  
           {user.name} \- {user.email}  
         \</li\>  
       ))}  
     \</ul\>  
   \</div\>  
 );  
}

# **1\. Explain `var`, `let`, and `const`**

`var`, `let`, and `const` are used to declare variables, but they behave differently in scope, reassignment, and hoisting.

## **`var`**

`var` is **function-scoped**, not block-scoped.

function testVar(): void {  
 if (true) {  
   var name \= "Surya";  
 }

 console.log(name); // Works  
}

Even though `name` is declared inside `if`, it is accessible outside because `var` ignores block scope.

### **Real-life scenario**

Imagine an office where a notice is placed inside one room, but everyone in the whole office can access it. That is how `var` behaves inside a function.

---

## **`let`**

`let` is **block-scoped** and can be reassigned.

function testLet(): void {  
 let count \= 1;  
 count \= 2;

 if (true) {  
   let message \= "Hello";  
   console.log(message);  
 }

 // console.log(message); // Error: message is not accessible here  
}

### **Real-life scenario**

A temporary token inside an OTP verification block should not be available outside that block. `let` is good for values that change but should stay limited to a scope.

---

## **`const`**

`const` is also **block-scoped**, but the variable cannot be reassigned.

const userName \= "Surya";

// userName \= "Rahul"; // Error

But for objects and arrays, internal values can still change.

const user \= {  
 name: "Surya",  
 age: 25,  
};

user.age \= 26; // Allowed

// user \= { name: "Rahul", age: 30 }; // Not allowed

### **Real-life scenario**

A user object may stay the same user reference, but its profile fields can update.

---

# **2\. What is hoisting?**

Hoisting means JavaScript moves declarations to the top of their scope during the memory creation phase before code execution.

## **`var` hoisting**

console.log(a); // undefined  
var a \= 10;

JavaScript internally treats it like:

var a;  
console.log(a);  
a \= 10;

## **`let` and `const` hoisting**

`let` and `const` are also hoisted, but they stay in the **Temporal Dead Zone** until the actual declaration line.

// console.log(x); // Error  
let x \= 10;

## **Function hoisting**

Function declarations are fully hoisted.

sayHello();

function sayHello(): void {  
 console.log("Hello");  
}

### **Real-life scenario**

Think of JavaScript preparing a guest list before an event starts. It knows `var a` exists, but does not know its value yet. For `let` and `const`, it knows they exist but does not allow access before their turn.

---

# **3\. Explain closures with an example**

A closure happens when an inner function remembers variables from its outer function even after the outer function has finished execution.

function createCounter(): () \=\> number {  
 let count \= 0;

 return function (): number {  
   count++;  
   return count;  
 };  
}

const counter \= createCounter();

console.log(counter()); // 1  
console.log(counter()); // 2  
console.log(counter()); // 3

Here, the returned function still remembers `count`.

### **Real-life scenario**

Imagine a shopping cart. The cart remembers how many items are added, even if the function that created the cart is no longer running.

function createCart(): {  
 addItem: () \=\> void;  
 getTotalItems: () \=\> number;  
} {  
 let totalItems \= 0;

 return {  
   addItem() {  
     totalItems++;  
   },  
   getTotalItems() {  
     return totalItems;  
   },  
 };  
}

const cart \= createCart();

cart.addItem();  
cart.addItem();

console.log(cart.getTotalItems()); // 2

Closures are useful for private variables, counters, caching, and function factories.

---

# **4\. What is the event loop?**

The event loop is the mechanism that allows JavaScript to handle asynchronous tasks even though JavaScript runs on a single main thread.

JavaScript executes synchronous code first, then handles async tasks like promises, timers, API responses, and events.

console.log("Start");

setTimeout(() \=\> {  
 console.log("Timer");  
}, 0);

Promise.resolve().then(() \=\> {  
 console.log("Promise");  
});

console.log("End");

Output:

Start  
End  
Promise  
Timer

### **Why?**

Execution order:

1. Synchronous code runs first.  
2. Microtasks run next.  
3. Macrotasks run after that.

### **Real-life scenario**

Imagine a restaurant cashier.

The cashier first handles the customer in front of them.  
 Then they handle urgent small pending tasks like payment confirmation.  
 Then they handle scheduled tasks like delivery pickup.

That is how the event loop manages tasks.

---

# **5\. Difference between microtask and macrotask queue**

JavaScript async tasks are divided mainly into two queues:

## **Microtask queue**

Higher priority queue.

Examples:

Promise.then()  
queueMicrotask()  
MutationObserver

## **Macrotask queue**

Lower priority queue.

Examples:

setTimeout()  
setInterval()  
setImmediate() // Node.js  
I/O events  
DOM events

Example:

setTimeout(() \=\> console.log("Macrotask"), 0);

Promise.resolve().then(() \=\> console.log("Microtask"));

console.log("Sync");

Output:

Sync  
Microtask  
Macrotask

### **Real-life scenario**

Microtasks are like urgent app notifications: “Payment successful, update UI now.”

Macrotasks are like scheduled reminders: “Send a notification after 5 seconds.”

---

# **6\. Explain promises**

A Promise represents a value that may be available now, later, or never.

It has three states:

pending  
fulfilled  
rejected

Example:

function fetchUser(id: number): Promise\<string\> {  
 return new Promise((resolve, reject) \=\> {  
   if (id \> 0\) {  
     resolve("User found");  
   } else {  
     reject("Invalid user id");  
   }  
 });  
}

fetchUser(1)  
 .then((result) \=\> {  
   console.log(result);  
 })  
 .catch((error) \=\> {  
   console.log(error);  
 });

### **Real-life scenario**

Ordering food online is like a Promise.

At first, the order is pending.  
 If the restaurant accepts it, it is fulfilled.  
 If the restaurant cancels it, it is rejected.

Promises help avoid callback hell and make async code easier to manage.

---

# **7\. Difference between `Promise.all`, `Promise.race`, `Promise.allSettled`**

## **`Promise.all`**

Waits for all promises to succeed. If one fails, the whole result fails.

const userPromise \= Promise.resolve("User");  
const postsPromise \= Promise.resolve("Posts");

Promise.all(\[userPromise, postsPromise\]).then((result) \=\> {  
 console.log(result); // \["User", "Posts"\]  
});

### **Real-life scenario**

Opening a dashboard where user profile, posts, and notifications are all required. If one fails, the dashboard cannot fully load.

---

## **`Promise.race`**

Returns the result of the first promise that settles, whether success or failure.

const api1 \= new Promise((resolve) \=\>  
 setTimeout(() \=\> resolve("API 1"), 1000\)  
);

const api2 \= new Promise((resolve) \=\>  
 setTimeout(() \=\> resolve("API 2"), 500\)  
);

Promise.race(\[api1, api2\]).then((result) \=\> {  
 console.log(result); // API 2  
});

### **Real-life scenario**

You request data from multiple servers and use whichever server responds first.

---

## **`Promise.allSettled`**

Waits for all promises to finish, whether they succeed or fail.

const p1 \= Promise.resolve("Success");  
const p2 \= Promise.reject("Failed");

Promise.allSettled(\[p1, p2\]).then((result) \=\> {  
 console.log(result);  
});

Output:

\[  
 { status: "fulfilled", value: "Success" },  
 { status: "rejected", reason: "Failed" }  
\]

### **Real-life scenario**

Uploading 10 images. Even if 2 fail, you still want to know which 8 succeeded.

---

# **8\. What is async/await?**

`async/await` is cleaner syntax for handling promises.

An `async` function always returns a Promise.

async function getUser(): Promise\<string\> {  
 return "Surya";  
}

Using `await` pauses execution inside the async function until the promise settles.

async function loadUser(): Promise\<void\> {  
 try {  
   const user \= await getUser();  
   console.log(user);  
 } catch (error) {  
   console.log("Something went wrong", error);  
 }  
}

### **Real-life scenario**

Instead of saying:

“Call restaurant, then if accepted call delivery, then if delivery accepted send message…”

You write the steps like a normal sequence:

const order \= await placeOrder();  
const delivery \= await assignDelivery(order);  
await notifyUser(delivery);

It makes async code easier to read.

---

# **9\. Explain callback hell and how to avoid it**

Callback hell happens when callbacks are nested inside callbacks, making code hard to read and maintain.

getUser(1, (user) \=\> {  
 getPosts(user.id, (posts) \=\> {  
   getComments(posts\[0\].id, (comments) \=\> {  
     console.log(comments);  
   });  
 });  
});

This becomes difficult to debug.

## **Avoid using Promises**

getUserPromise(1)  
 .then((user) \=\> getPostsPromise(user.id))  
 .then((posts) \=\> getCommentsPromise(posts\[0\].id))  
 .then((comments) \=\> console.log(comments))  
 .catch((error) \=\> console.log(error));

## **Better: use async/await**

async function loadComments(): Promise\<void\> {  
 try {  
   const user \= await getUserPromise(1);  
   const posts \= await getPostsPromise(user.id);  
   const comments \= await getCommentsPromise(posts\[0\].id);

   console.log(comments);  
 } catch (error) {  
   console.log(error);  
 }  
}

### **Real-life scenario**

Callback hell is like asking one person for permission, then another, then another, all inside each previous conversation. Promises and async/await make the flow linear.

---

# **10\. What is debouncing?**

Debouncing means delaying a function until the user stops performing an action for a specific time.

function debounce\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 delay: number  
): (...args: Parameters\<T\>) \=\> void {  
 let timer: ReturnType\<typeof setTimeout\>;

 return (...args: Parameters\<T\>) \=\> {  
   clearTimeout(timer);

   timer \= setTimeout(() \=\> {  
     fn(...args);  
   }, delay);  
 };  
}

Example:

const search \= debounce((query: string) \=\> {  
 console.log("Searching for:", query);  
}, 500);

search("j");  
search("ja");  
search("jav");  
search("java");

Only the final call runs after 500ms.

### **Real-life scenario**

Search box autocomplete. You should not call the API on every key press. Wait until the user stops typing.

---

# **11\. What is throttling?**

Throttling means allowing a function to run at most once in a fixed time interval.

function throttle\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 limit: number  
): (...args: Parameters\<T\>) \=\> void {  
 let inThrottle \= false;

 return (...args: Parameters\<T\>) \=\> {  
   if (\!inThrottle) {  
     fn(...args);  
     inThrottle \= true;

     setTimeout(() \=\> {  
       inThrottle \= false;  
     }, limit);  
   }  
 };  
}

Example:

const handleScroll \= throttle(() \=\> {  
 console.log("Scroll event handled");  
}, 1000);

### **Real-life scenario**

Scroll events can fire hundreds of times per second. Throttling ensures your function runs only once every fixed interval.

---

# **12\. What is currying?**

Currying means transforming a function with multiple arguments into a sequence of functions, each taking one argument.

Normal function:

function add(a: number, b: number): number {  
 return a \+ b;  
}

Curried function:

function curriedAdd(a: number): (b: number) \=\> number {  
 return function (b: number): number {  
   return a \+ b;  
 };  
}

console.log(curriedAdd(5)(10)); // 15

### **Real-life scenario**

Suppose tax is fixed for a country. Instead of passing tax every time, you create a reusable function.

function calculatePriceWithTax(taxRate: number) {  
 return function (price: number): number {  
   return price \+ price \* taxRate;  
 };  
}

const indiaGST \= calculatePriceWithTax(0.18);

console.log(indiaGST(1000)); // 1180  
console.log(indiaGST(500));  // 590

Currying is useful for reusable configuration.

---

# **13\. What is memoization?**

Memoization means caching the result of an expensive function so repeated calls with the same input are faster.

function memoize(fn: (num: number) \=\> number): (num: number) \=\> number {  
 const cache: Record\<number, number\> \= {};

 return (num: number): number \=\> {  
   if (num in cache) {  
     return cache\[num\];  
   }

   const result \= fn(num);  
   cache\[num\] \= result;  
   return result;  
 };  
}

Example:

const slowSquare \= (num: number): number \=\> {  
 console.log("Calculating...");  
 return num \* num;  
};

const memoizedSquare \= memoize(slowSquare);

console.log(memoizedSquare(5)); // Calculates  
console.log(memoizedSquare(5)); // Uses cache

### **Real-life scenario**

If delivery charge for the same pin code is calculated repeatedly, memoization avoids recalculating it again and again.

---

# **14\. Difference between shallow copy and deep copy**

## **Shallow copy**

A shallow copy copies only the first level. Nested objects still share reference.

const user \= {  
 name: "Surya",  
 address: {  
   city: "Kolkata",  
 },  
};

const copy \= { ...user };

copy.address.city \= "Delhi";

console.log(user.address.city); // Delhi

The nested `address` object is shared.

---

## **Deep copy**

A deep copy copies nested objects also.

const user2 \= {  
 name: "Surya",  
 address: {  
   city: "Kolkata",  
 },  
};

const deepCopy \= structuredClone(user2);

deepCopy.address.city \= "Delhi";

console.log(user2.address.city); // Kolkata

### **Real-life scenario**

Shallow copy is like photocopying a folder cover but keeping the same papers inside.

Deep copy is like photocopying the folder and every paper inside it.

---

# **15\. Difference between `==` and `===`**

## **`==`**

Compares values after type conversion.

console.log(5 \== "5"); // true

JavaScript converts `"5"` to number `5`.

## **`===`**

Compares value and type both.

console.log(5 \=== "5"); // false

### **Real-life scenario**

`==` says:

“Room number 101 and string '101' look same, so okay.”

`===` says:

“One is a number, one is text. Not same.”

In professional code, prefer `===`.

---

# **16\. Explain `this` keyword in JavaScript**

`this` refers to the object that is calling the function.

const user \= {  
 name: "Surya",  
 greet() {  
   console.log(this.name);  
 },  
};

user.greet(); // Surya

Here, `this` refers to `user`.

But in a normal standalone function:

function showThis(): void {  
 console.log(this);  
}

The value of `this` depends on how the function is called.

## **Arrow function and `this`**

Arrow functions do not have their own `this`. They take `this` from their surrounding scope.

const userObj \= {  
 name: "Surya",  
 normalFunction() {  
   console.log(this.name);  
 },  
 arrowFunction: () \=\> {  
   console.log(this);  
 },  
};

### **Real-life scenario**

Inside an object method, `this` is like saying “this current user/account/product.”

But if you pass the method somewhere else, it may lose its original owner.

---

# **17\. Difference between arrow function and normal function**

## **Normal function**

Has its own `this`.

function add(a: number, b: number): number {  
 return a \+ b;  
}

Can be used as constructor.

function User(this: { name: string }, name: string) {  
 this.name \= name;  
}  
---

## **Arrow function**

Does not have its own `this`.

const addArrow \= (a: number, b: number): number \=\> {  
 return a \+ b;  
};

Shorter syntax.

const square \= (num: number): number \=\> num \* num;

Cannot be used as constructor.

### **Real-life scenario**

Use normal functions for object methods where `this` matters.

Use arrow functions for callbacks, array methods, and short functions.

const numbers \= \[1, 2, 3\];

const doubled \= numbers.map((num) \=\> num \* 2);  
---

# **18\. What are prototypes?**

Every JavaScript object has an internal link to another object called its prototype.

A prototype allows objects to share methods.

function Person(this: any, name: string) {  
 this.name \= name;  
}

Person.prototype.sayHello \= function (): void {  
 console.log(\`Hello, I am \${this.name}\`);  
};

const person1 \= new (Person as any)("Surya");

person1.sayHello(); // Hello, I am Surya

### **Real-life scenario**

Suppose thousands of users need the same `login()` method. Instead of copying that method into every user object, JavaScript keeps it in one shared prototype.

This saves memory.

---

# **19\. Explain prototypal inheritance**

Prototypal inheritance means one object can access properties and methods from another object through the prototype chain.

const animal \= {  
 eat(): void {  
   console.log("Eating");  
 },  
};

const dog \= Object.create(animal);

dog.bark \= function (): void {  
 console.log("Barking");  
};

dog.eat();  // Eating  
dog.bark(); // Barking

Here, `dog` does not have `eat`, but it gets it from `animal`.

### **Using class syntax**

class Animal {  
 eat(): void {  
   console.log("Eating");  
 }  
}

class Dog extends Animal {  
 bark(): void {  
   console.log("Barking");  
 }  
}

const dogObj \= new Dog();

dogObj.eat();  
dogObj.bark();

### **Real-life scenario**

A payment user can inherit common user behavior like login/logout, while also having special payment methods.

---

# **20\. What is destructuring?**

Destructuring extracts values from arrays or objects into variables.

## **Object destructuring**

const user \= {  
 name: "Surya",  
 age: 25,  
};

const { name, age } \= user;

console.log(name);  
console.log(age);

## **Array destructuring**

const coordinates: \[number, number\] \= \[10, 20\];

const \[x, y\] \= coordinates;

console.log(x); // 10  
console.log(y); // 20

### **Real-life scenario**

When an API returns a user object, destructuring helps take only the fields you need.

type User \= {  
 id: number;  
 email: string;  
 role: string;  
};

const apiUser: User \= {  
 id: 1,  
 email: "test@example.com",  
 role: "admin",  
};

const { email, role } \= apiUser;  
---

# **21\. What are spread and rest operators?**

Both use `...`, but their purpose is different.

## **Spread**

Spread expands values.

const numbers \= \[1, 2, 3\];  
const newNumbers \= \[...numbers, 4, 5\];

console.log(newNumbers); // \[1, 2, 3, 4, 5\]

Object spread:

const user \= {  
 name: "Surya",  
 age: 25,  
};

const updatedUser \= {  
 ...user,  
 age: 26,  
};

### **Real-life scenario**

Updating a user profile without mutating the original object.

---

## **Rest**

Rest collects multiple values.

function sum(...numbers: number\[\]): number {  
 return numbers.reduce((total, num) \=\> total \+ num, 0);  
}

console.log(sum(1, 2, 3)); // 6

### **Real-life scenario**

A cart total function can accept any number of product prices.

---

# **22\. What is optional chaining?**

Optional chaining `?.` safely accesses nested properties without throwing an error.

type User \= {  
 profile?: {  
   address?: {  
     city?: string;  
   };  
 };  
};

const user: User \= {};

console.log(user.profile?.address?.city); // undefined

Without optional chaining:

// user.profile.address.city // Error

### **Real-life scenario**

API data may not always contain full profile details. Optional chaining prevents your app from crashing.

---

# **23\. What is nullish coalescing?**

Nullish coalescing `??` gives a default value only when the left side is `null` or `undefined`.

const username: string \| null \= null;

const displayName \= username ?? "Guest";

console.log(displayName); // Guest

Difference from `||`:

const count \= 0;

console.log(count \|\| 10); // 10  
console.log(count ?? 10); // 0

### **Real-life scenario**

If product stock is `0`, it is a valid value. You should not replace it with a default number.

Use `??` when `0`, `false`, or empty string are valid values.

---

# **24\. Difference between `map`, `filter`, `reduce`, and `forEach`**

## **`map`**

Transforms every item and returns a new array.

const prices \= \[100, 200, 300\];

const withTax \= prices.map((price) \=\> price \* 1.18);

console.log(withTax);

Use when you want a changed version of every item.

---

## **`filter`**

Returns items that match a condition.

const users \= \[  
 { name: "A", active: true },  
 { name: "B", active: false },  
\];

const activeUsers \= users.filter((user) \=\> user.active);

Use when you want to remove unwanted items.

---

## **`reduce`**

Converts an array into a single value.

const cart \= \[100, 200, 300\];

const total \= cart.reduce((sum, price) \=\> sum \+ price, 0);

console.log(total); // 600

Use for totals, grouping, counting, object building.

---

## **`forEach`**

Runs logic for each item but does not return a new array.

const names \= \["A", "B", "C"\];

names.forEach((name) \=\> {  
 console.log(name);  
});

Use for side effects like logging or calling a function.

---

# **25\. Implement `Array.prototype.map`**

export {};

declare global {  
 interface Array\<T\> {  
   myMap\<U\>(  
     callback: (value: T, index: number, array: T\[\]) \=\> U,  
     thisArg?: unknown  
   ): U\[\];  
 }  
}

Array.prototype.myMap \= function \<T, U\>(  
 this: T\[\],  
 callback: (value: T, index: number, array: T\[\]) \=\> U,  
 thisArg?: unknown  
): U\[\] {  
 if (this \== null) {  
   throw new TypeError("Array.prototype.myMap called on null or undefined");  
 }

 if (typeof callback \!== "function") {  
   throw new TypeError("Callback must be a function");  
 }

 const result: U\[\] \= \[\];

 for (let i \= 0; i \< this.length; i++) {  
   result\[i\] \= callback.call(thisArg, this\[i\], i, this);  
 }

 return result;  
};

Usage:

const nums \= \[1, 2, 3\];

const doubled \= nums.myMap((num) \=\> num \* 2);

console.log(doubled); // \[2, 4, 6\]

### **Real-life scenario**

If you have product prices and want to add GST to each price, `map` creates a new transformed list.

---

# **26\. Implement debounce function**

function debounce\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 delay: number  
): (...args: Parameters\<T\>) \=\> void {  
 let timer: ReturnType\<typeof setTimeout\>;

 return (...args: Parameters\<T\>) \=\> {  
   clearTimeout(timer);

   timer \= setTimeout(() \=\> {  
     fn(...args);  
   }, delay);  
 };  
}

Usage:

const searchProducts \= debounce((query: string) \=\> {  
 console.log(\`API call for: \${query}\`);  
}, 500);

searchProducts("m");  
searchProducts("mo");  
searchProducts("mob");  
searchProducts("mobile");

Only the final call runs.

### **Real-life scenario**

Search input API calls should happen only after the user stops typing.

---

# **27\. Implement throttle function**

function throttle\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 limit: number  
): (...args: Parameters\<T\>) \=\> void {  
 let canRun \= true;

 return (...args: Parameters\<T\>) \=\> {  
   if (\!canRun) return;

   fn(...args);  
   canRun \= false;

   setTimeout(() \=\> {  
     canRun \= true;  
   }, limit);  
 };  
}

Usage:

const onScroll \= throttle(() \=\> {  
 console.log("Scroll handled");  
}, 1000);

### **Real-life scenario**

When a user scrolls, hundreds of scroll events fire. Throttling limits expensive operations.

---

# **28\. Flatten a nested array**

type NestedArray\<T\> \= Array\<T \| NestedArray\<T\>\>;

function flattenArray\<T\>(arr: NestedArray\<T\>): T\[\] {  
 const result: T\[\] \= \[\];

 for (const item of arr) {  
   if (Array.isArray(item)) {  
     result.push(...flattenArray(item));  
   } else {  
     result.push(item);  
   }  
 }

 return result;  
}

Usage:

const nested \= \[1, \[2, \[3, 4\], 5\], 6\];

console.log(flattenArray(nested)); // \[1, 2, 3, 4, 5, 6\]

### **Real-life scenario**

Menu categories may have subcategories inside subcategories. Flattening helps show all items in a single list.

---

# **29\. Remove duplicates from an array**

## **Using `Set`**

function removeDuplicates\<T\>(arr: T\[\]): T\[\] {  
 return \[...new Set(arr)\];  
}

Usage:

console.log(removeDuplicates(\[1, 2, 2, 3, 3, 4\]));  
// \[1, 2, 3, 4\]

## **Manual approach**

function removeDuplicatesManual\<T\>(arr: T\[\]): T\[\] {  
 const result: T\[\] \= \[\];

 for (const item of arr) {  
   if (\!result.includes(item)) {  
     result.push(item);  
   }  
 }

 return result;  
}

### **Real-life scenario**

A user may select the same tag multiple times. You store only unique tags.

---

# **30\. Reverse a string without built-in methods**

Without using `reverse()`:

function reverseString(str: string): string {  
 let reversed \= "";

 for (let i \= str.length \- 1; i \>= 0; i--) {  
   reversed \+= str\[i\];  
 }

 return reversed;  
}

Usage:

console.log(reverseString("hello")); // olleh

### **Real-life scenario**

Useful for understanding loops and string manipulation in interviews.

---

# **31\. Check if a string is palindrome**

A palindrome reads the same forward and backward.

function isPalindrome(str: string): boolean {  
 const cleaned \= str.toLowerCase().replace(/\[^a-z0-9\]/g, "");

 let left \= 0;  
 let right \= cleaned.length \- 1;

 while (left \< right) {  
   if (cleaned\[left\] \!== cleaned\[right\]) {  
     return false;  
   }

   left++;  
   right--;  
 }

 return true;  
}

Usage:

console.log(isPalindrome("madam")); // true  
console.log(isPalindrome("hello")); // false

### **Real-life scenario**

Palindrome checking is common in validation, puzzle apps, and interview string problems.

---

# **32\. Find the first non-repeating character**

function firstNonRepeatingChar(str: string): string \| null {  
 const frequency: Record\<string, number\> \= {};

 for (const char of str) {  
   frequency\[char\] \= (frequency\[char\] \|\| 0\) \+ 1;  
 }

 for (const char of str) {  
   if (frequency\[char\] \=== 1\) {  
     return char;  
   }  
 }

 return null;  
}

Usage:

console.log(firstNonRepeatingChar("aabbcdd")); // c  
console.log(firstNonRepeatingChar("aabb"));    // null

### **Real-life scenario**

Finding the first unique coupon code character, username pattern, or first unique event in a stream.

---

# **33\. Count frequency of characters in a string**

function countCharacterFrequency(str: string): Record\<string, number\> {  
 const frequency: Record\<string, number\> \= {};

 for (const char of str) {  
   frequency\[char\] \= (frequency\[char\] \|\| 0\) \+ 1;  
 }

 return frequency;  
}

Usage:

console.log(countCharacterFrequency("hello"));

Output:

{  
 h: 1,  
 e: 1,  
 l: 2,  
 o: 1  
}

### **Real-life scenario**

Used in analytics, search ranking, spam detection, and text processing.

---

# **34\. Merge two sorted arrays**

function mergeSortedArrays(arr1: number\[\], arr2: number\[\]): number\[\] {  
 const result: number\[\] \= \[\];

 let i \= 0;  
 let j \= 0;

 while (i \< arr1.length && j \< arr2.length) {  
   if (arr1\[i\] \<= arr2\[j\]) {  
     result.push(arr1\[i\]);  
     i++;  
   } else {  
     result.push(arr2\[j\]);  
     j++;  
   }  
 }

 while (i \< arr1.length) {  
   result.push(arr1\[i\]);  
   i++;  
 }

 while (j \< arr2.length) {  
   result.push(arr2\[j\]);  
   j++;  
 }

 return result;  
}

Usage:

console.log(mergeSortedArrays(\[1, 3, 5\], \[2, 4, 6\]));  
// \[1, 2, 3, 4, 5, 6\]

### **Real-life scenario**

Combining two sorted lists of transactions by amount or two sorted search result pages.

---

# **35\. Find missing number in an array**

Assume numbers are from `1` to `n` and one number is missing.

function findMissingNumber(arr: number\[\], n: number): number {  
 const expectedSum \= (n \* (n \+ 1)) / 2;  
 const actualSum \= arr.reduce((sum, num) \=\> sum \+ num, 0);

 return expectedSum \- actualSum;  
}

Usage:

console.log(findMissingNumber(\[1, 2, 4, 5\], 5)); // 3

### **Real-life scenario**

If invoice numbers should be continuous and one invoice number is missing, this logic helps detect it.

---

# **36\. Find second largest element**

function findSecondLargest(arr: number\[\]): number \| null {  
 if (arr.length \< 2\) return null;

 let largest \= \-Infinity;  
 let secondLargest \= \-Infinity;

 for (const num of arr) {  
   if (num \> largest) {  
     secondLargest \= largest;  
     largest \= num;  
   } else if (num \> secondLargest && num \!== largest) {  
     secondLargest \= num;  
   }  
 }

 return secondLargest \=== \-Infinity ? null : secondLargest;  
}

Usage:

console.log(findSecondLargest(\[10, 5, 20, 8\])); // 10  
console.log(findSecondLargest(\[5, 5, 5\]));      // null

### **Real-life scenario**

Finding the second highest score in an exam leaderboard.

---

# **37\. Write Fibonacci program**

Fibonacci series:

0, 1, 1, 2, 3, 5, 8, 13...

Each number is the sum of the previous two.

## **Iterative approach**

function fibonacci(n: number): number\[\] {  
 const result: number\[\] \= \[\];

 let first \= 0;  
 let second \= 1;

 for (let i \= 0; i \< n; i++) {  
   result.push(first);

   const next \= first \+ second;  
   first \= second;  
   second \= next;  
 }

 return result;  
}

Usage:

console.log(fibonacci(7));  
// \[0, 1, 1, 2, 3, 5, 8\]

## **Recursive nth Fibonacci**

function fibonacciNth(n: number): number {  
 if (n \<= 1\) return n;

 return fibonacciNth(n \- 1\) \+ fibonacciNth(n \- 2);  
}

Usage:

console.log(fibonacciNth(6)); // 8

### **Real-life scenario**

Fibonacci is used to teach recursion, dynamic programming, growth patterns, and sequence-based logic.

---

# **38\. Explain how garbage collection works in JS**

Garbage collection is the process where JavaScript automatically frees memory that is no longer needed.

When you create objects, arrays, or functions, memory is allocated.

let user: { name: string } \| null \= {  
 name: "Surya",  
};

user \= null;

After `user = null`, the object `{ name: "Surya" }` has no reference pointing to it. JavaScript can remove it from memory.

## **Main idea: reachability**

JavaScript keeps values that are reachable from active references.

If something cannot be reached anymore, it becomes garbage.

function createUser(): void {  
 const user \= {  
   name: "Surya",  
 };

 console.log(user.name);  
}

createUser();

After the function finishes, `user` is no longer needed, so it can be cleaned.

## **Common memory leak example**

const users: object\[\] \= \[\];

function addUser(): void {  
 users.push({  
   name: "User",  
   data: new Array(100000).fill("data"),  
 });  
}

If you keep pushing into the global `users` array and never remove data, garbage collector cannot clean it because references still exist.

### **Real-life scenario**

Imagine a hotel room.

If a guest checks out and gives back the key, the room can be cleaned and reused.

But if the system still shows the guest as checked in, the room cannot be cleaned.

That is memory leakage.

## **Common causes of memory leaks**

1. Global variables holding unnecessary data.  
2. Forgotten timers.  
3. Event listeners not removed.  
4. Large caches without cleanup.  
5. Closures keeping old data alive.

Example with event listener cleanup:

function attachListener(button: HTMLButtonElement): void {  
 const handleClick \= (): void \=\> {  
   console.log("Clicked");  
 };

 button.addEventListener("click", handleClick);

 // Later cleanup  
 button.removeEventListener("click", handleClick);  
}

Garbage collection is automatic, but developers must avoid keeping unnecessary references.

# **1\. What is Next.js?**

## **Definition**

Next.js is a **React framework** used to build production-ready web applications. React mainly handles UI, but Next.js adds routing, rendering strategies, API endpoints, image optimization, server components, middleware/proxy, caching, and performance features on top of React. Next.js describes itself as “the React Framework for the Web.”

## **Real-life scenario**

If React is like the engine of a car, Next.js is the complete car with engine, wheels, dashboard, routing, security, optimization, and deployment-ready structure.

## **Example**

// app/page.tsx

export default function HomePage(): JSX.Element {  
 return \<h1\>Welcome to Next.js\</h1\>;  
}

This file automatically becomes the `/` route.

## **Interview answer**

Next.js is a full-stack React framework that helps build fast, SEO-friendly, scalable applications. It supports server-side rendering, static generation, client-side rendering, API routes or route handlers, file-based routing, image optimization, and server components.

---

# **2\. Difference Between React and Next.js**

## **Definition**

React is a **UI library**, while Next.js is a **framework built on React**.

React gives you components. Next.js gives you components plus routing, server rendering, static generation, API handling, image optimization, and project structure.

## **Real-life scenario**

React is like buying ingredients. Next.js is like getting a full kitchen setup with recipe, gas, oven, and serving system.

## **Comparison**

| Feature | React | Next.js |
| ----- | ----- | ----- |
| Type | Library | Framework |
| Routing | Need React Router | Built-in file-based routing |
| SEO | Needs extra setup | Better by default with SSR/SSG |
| Backend endpoints | Not built-in | API routes / route handlers |
| Image optimization | Manual | Built-in Image component |
| Rendering | Mostly CSR by default | SSR, SSG, CSR, ISR |

## **Example**

React route usually needs setup:

\<Route path="/about" element={\<About /\>} /\>

Next.js route is file-based:

// app/about/page.tsx

export default function AboutPage(): JSX.Element {  
 return \<h1\>About Page\</h1\>;  
}

## **Interview answer**

React focuses on building UI components. Next.js uses React and adds production features like routing, SSR, SSG, API routes, image optimization, caching, and performance improvements.

---

# **3\. What is Server-Side Rendering?**

## **Definition**

Server-side rendering, or SSR, means the HTML is generated on the server for every request. In the Pages Router, Next.js documents SSR as rendering page HTML on each request.

## **Real-life scenario**

A logged-in user dashboard should show fresh data every time the user opens it. SSR is useful because the page can be generated with latest data on the server.

## **App Router example**

// app/users/page.tsx

type User \= {  
 id: number;  
 name: string;  
};

async function getUsers(): Promise\<User\[\]\> {  
 const response \= await fetch("https\://jsonplaceholder.typicode.com/users", {  
   cache: "no-store",  
 });

 return response.json();  
}

export default async function UsersPage(): Promise\<JSX.Element\> {  
 const users \= await getUsers();

 return (  
   \<div\>  
     \<h1\>Users\</h1\>

     {users.map((user) \=\> (  
       \<p key={user.id}\>{user.name}\</p\>  
     ))}  
   \</div\>  
 );  
}

## **Interview answer**

SSR means the server generates HTML at request time. It is useful for dynamic pages where data changes frequently, like dashboards, account pages, and personalized content.

---

# **4\. What is Static Site Generation?**

## **Definition**

Static Site Generation, or SSG, means HTML is generated at build time and reused for requests. Next.js documentation says statically generated page HTML is created during `next build` and can be cached by a CDN.

## **Real-life scenario**

A blog article, privacy policy page, landing page, or documentation page does not change every second. So generating it once during build makes it very fast.

## **Example**

// app/about/page.tsx

export default function AboutPage(): JSX.Element {  
 return (  
   \<main\>  
     \<h1\>About Company\</h1\>  
     \<p\>This page can be statically generated.\</p\>  
   \</main\>  
 );  
}

## **Interview answer**

SSG generates HTML at build time. It is best for pages where content does not change often, such as blogs, documentation, marketing pages, and product landing pages.

---

# **5\. SSR vs SSG vs CSR**

## **Definition**

These are three different rendering strategies.

| Rendering | Full Form | When HTML is generated | Best for |
| ----- | ----- | ----- | ----- |
| SSR | Server-Side Rendering | On every request | Dynamic data |
| SSG | Static Site Generation | At build time | Static content |
| CSR | Client-Side Rendering | In browser using JavaScript | Highly interactive client UI |

Next.js supports a hybrid model where an app can combine SSR, SSG, and CSR depending on the page’s need.

## **Real-life scenario**

For an ecommerce app:

| Page | Best rendering |
| ----- | ----- |
| Home page | SSG |
| Product detail | SSG or ISR |
| User dashboard | SSR |
| Cart interaction | CSR |
| Admin table filters | CSR |

## **CSR example**

"use client";

import { useEffect, useState } from "react";

type Product \= {  
 id: number;  
 title: string;  
};

export default function ProductList(): JSX.Element {  
 const \[products, setProducts\] \= useState\<Product\[\]\>(\[\]);

 useEffect(() \=\> {  
   async function loadProducts(): Promise\<void\> {  
     const response \= await fetch("/api/products");  
     const data: Product\[\] \= await response.json();  
     setProducts(data);  
   }

   loadProducts();  
 }, \[\]);

 return (  
   \<div\>  
     {products.map((product) \=\> (  
       \<p key={product.id}\>{product.title}\</p\>  
     ))}  
   \</div\>  
 );  
}

## **Interview answer**

SSR renders fresh HTML on each request. SSG renders HTML at build time. CSR renders content in the browser after JavaScript loads. In Next.js, we choose based on freshness, SEO, and interactivity needs.

---

# **6\. What is ISR?**

## **Definition**

ISR means **Incremental Static Regeneration**. It allows static pages to be updated after deployment without rebuilding the whole site. Next.js docs describe ISR as a way to update static content without rebuilding the entire site and reduce server load by serving prerendered static pages.

## **Real-life scenario**

A product page may change price or stock every few minutes. You do not want to rebuild the entire website every time. ISR lets you regenerate only that page after a time interval.

## **Example**

// app/products/page.tsx

type Product \= {  
 id: number;  
 title: string;  
};

async function getProducts(): Promise\<Product\[\]\> {  
 const response \= await fetch("https\://dummyjson.com/products", {  
   next: {  
     revalidate: 60,  
   },  
 });

 const data \= await response.json();  
 return data.products;  
}

export default async function ProductsPage(): Promise\<JSX.Element\> {  
 const products \= await getProducts();

 return (  
   \<div\>  
     \<h1\>Products\</h1\>

     {products.map((product) \=\> (  
       \<p key={product.id}\>{product.title}\</p\>  
     ))}  
   \</div\>  
 );  
}

Here, the page can be revalidated every 60 seconds.

## **Interview answer**

ISR is a middle ground between SSG and SSR. It gives static performance but allows content to update in the background after a specific interval.

---

# **7\. What are API Routes?**

## **Definition**

API routes allow you to create backend endpoints inside a Next.js application. In the Pages Router, these are called API Routes. In the App Router, the equivalent is called Route Handlers, and Next.js says Route Handlers are available inside the `app` directory and are equivalent to API Routes in the `pages` directory.

## **Real-life scenario**

A contact form can submit data to a Next.js backend endpoint without needing a separate Express server.

## **App Router route handler example**

// app/api/users/route.ts

import { NextResponse } from "next/server";

type User \= {  
 id: number;  
 name: string;  
};

export async function GET(): Promise\<NextResponse\<User\[\]\>\> {  
 const users: User\[\] \= \[  
   { id: 1, name: "Surya" },  
   { id: 2, name: "Rahul" },  
 \];

 return NextResponse.json(users);  
}

Request URL:

/api/users

## **Interview answer**

API routes or route handlers let us create backend endpoints inside Next.js. They are useful for form submission, authentication, webhooks, small backend logic, or connecting frontend to database/services.

---

# **8\. Explain File-Based Routing**

## **Definition**

File-based routing means routes are created based on the folder and file structure.

In the App Router, `page.tsx` creates a route. The App Router documentation covers layouts, navigation, server components, and file-based routing patterns.

## **Real-life scenario**

Instead of manually writing routes like React Router, you create files and folders. The folder structure becomes your URL structure.

## **Example**

app/  
 page.tsx              → /  
 about/  
   page.tsx            → /about  
 contact/  
   page.tsx            → /contact  
// app/contact/page.tsx

export default function ContactPage(): JSX.Element {  
 return \<h1\>Contact Us\</h1\>;  
}

## **Interview answer**

Next.js uses file-based routing. In App Router, every folder can represent a route segment, and `page.tsx` defines the UI for that route.

---

# **9\. What is Dynamic Routing?**

## **Definition**

Dynamic routing means creating routes where part of the URL is variable.

## **Real-life scenario**

For ecommerce product pages, you cannot manually create a route for every product. You use a dynamic route like `/products/[id]`.

## **Example**

app/  
 products/  
   \[id\]/  
     page.tsx

This handles:

/products/1  
/products/2  
/products/iphone-15

## **TypeScript example**

// app/products/\[id\]/page.tsx

type ProductPageProps \= {  
 params: Promise\<{  
   id: string;  
 }\>;  
};

export default async function ProductPage({  
 params,  
}: ProductPageProps): Promise\<JSX.Element\> {  
 const { id } \= await params;

 return \<h1\>Product ID: {id}\</h1\>;  
}

## **Interview answer**

Dynamic routing allows us to create routes with variable parameters using square brackets. It is useful for product details, user profiles, blog posts, and order detail pages.

---

# **10\. How Do You Optimize Images in Next.js?**

## **Definition**

Next.js provides an Image component for automatic image optimization. Official docs mention benefits like serving correctly sized images, modern formats like WebP, preventing layout shift, lazy loading, and resizing images on demand.

## **Real-life scenario**

If your ecommerce app has large product images, loading raw images can slow the page. Next.js Image helps serve optimized images based on device size.

## **Example**

import Image from "next/image";

export default function ProfileImage(): JSX.Element {  
 return (  
   \<Image  
     src="/profile.jpg"  
     alt="User profile"  
     width={300}  
     height={300}  
     priority  
   /\>  
 );  
}

## **Remote image config**

// next.config.ts

import type { NextConfig } from "next";

const nextConfig: NextConfig \= {  
 images: {  
   remotePatterns: \[  
     {  
       protocol: "https",  
       hostname: "example.com",  
     },  
   \],  
 },  
};

export default nextConfig;

## **Interview answer**

I use the `next/image` component, define width and height to avoid layout shift, use `priority` for above-the-fold images, use lazy loading for normal images, configure remote image domains, and provide meaningful `alt` text.

---

# **11\. What is Hydration?**

## **Definition**

Hydration is the process where React attaches JavaScript behavior and event handlers to HTML that was already rendered by the server. Next.js explains hydration as React converting prerendered HTML into a fully interactive application by attaching event handlers.

## **Real-life scenario**

A server sends a ready HTML button to the browser. At first, it is visible. After hydration, the button becomes clickable because React attaches the `onClick` behavior.

## **Example**

"use client";

import { useState } from "react";

export default function Counter(): JSX.Element {  
 const \[count, setCount\] \= useState\<number\>(0);

 return (  
   \<button onClick={() \=\> setCount((prev) \=\> prev \+ 1)}\>  
     Count: {count}  
   \</button\>  
 );  
}

The button appears in HTML, but it becomes interactive after hydration.

## **Interview answer**

Hydration is when React makes server-rendered HTML interactive on the client by attaching JavaScript event handlers.

---

# **12\. What Causes Hydration Errors?**

## **Definition**

Hydration errors happen when the HTML generated on the server does not match the first render in the browser. Official Next.js docs list common causes such as incorrect HTML nesting, browser-only APIs like `window` or `localStorage` in render logic, time-dependent APIs like `Date()`, browser extensions modifying HTML, and CSS-in-JS misconfiguration.

## **Real-life scenario**

Server renders:

Time: 10:00:00

Browser immediately renders:

Time: 10:00:01

React sees different content and throws a hydration warning.

## **Bad example**

export default function Page(): JSX.Element {  
 return \<p\>{new Date().toLocaleTimeString()}\</p\>;  
}

This can cause mismatch because server and client time may differ.

## **Safer example**

"use client";

import { useEffect, useState } from "react";

export default function TimeDisplay(): JSX.Element {  
 const \[time, setTime\] \= useState\<string\>("");

 useEffect(() \=\> {  
   setTime(new Date().toLocaleTimeString());  
 }, \[\]);

 return \<p\>{time}\</p\>;  
}

## **Interview answer**

Hydration errors happen when server-rendered HTML and client-rendered HTML do not match. Common reasons are using `window`, `localStorage`, `Date`, random values, invalid HTML nesting, or rendering different content on server and client.

---

# **13\. What is Middleware in Next.js?**

## **Definition**

Middleware is logic that runs before a request reaches the final page or route. It is commonly used for authentication, redirects, rewrites, A/B testing, and internationalization. The official Next.js site describes middleware as a way to control incoming requests and define routing and access rules.

In newer Next.js versions, the docs also show `Proxy` / `proxy.ts` in the App Router docs, but many interviewers still use the term “middleware.”

## **Real-life scenario**

If a user tries to access `/dashboard` without login, middleware can redirect them to `/login`.

## **Example**

// middleware.ts or proxy.ts depending on Next.js version/setup

import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest): NextResponse {  
 const token \= request.cookies.get("token")?.value;  
 const isDashboardRoute \= request.nextUrl.pathname.startsWith("/dashboard");

 if (isDashboardRoute && \!token) {  
   return NextResponse.redirect(new URL("/login", request.url));  
 }

 return NextResponse.next();  
}

export const config \= {  
 matcher: \["/dashboard/:path\*"\],  
};

## **Interview answer**

Middleware runs before route handling. I use it for authentication checks, redirects, rewrites, locale handling, and request-based routing decisions.

---

# **14\. App Router vs Pages Router**

## **Definition**

Next.js has two routing systems:

| Router | Folder | Main file style |
| ----- | ----- | ----- |
| Pages Router | `pages/` | `pages/index.tsx`, `pages/api/*` |
| App Router | `app/` | `app/page.tsx`, `layout.tsx`, `route.ts` |

The App Router is the modern routing system built around layouts, server components, route handlers, and advanced routing patterns.

## **Real-life scenario**

Older Next.js projects may use Pages Router. Newer projects usually use App Router.

## **Pages Router example**

// pages/about.tsx

export default function AboutPage(): JSX.Element {  
 return \<h1\>About Page\</h1\>;  
}

## **App Router example**

// app/about/page.tsx

export default function AboutPage(): JSX.Element {  
 return \<h1\>About Page\</h1\>;  
}

## **Interview answer**

Pages Router uses the `pages` directory and older data-fetching methods like `getServerSideProps` and `getStaticProps`. App Router uses the `app` directory, supports layouts, server components, route handlers, streaming, and modern React features.

---

# **15\. Client Component vs Server Component**

## **Definition**

Server Components render on the server and do not send their JavaScript to the browser. Client Components run in the browser and are needed for state, effects, refs, and event handlers. Next.js docs explain Server and Client Components and when to use them together.

## **Real-life scenario**

A product details page can be a Server Component because it mainly displays data. A quantity selector must be a Client Component because it uses button clicks and state.

## **Server Component example**

// app/products/page.tsx

export default async function ProductsPage(): Promise\<JSX.Element\> {  
 const response \= await fetch("https\://dummyjson.com/products");  
 const data \= await response.json();

 return \<h1\>Total Products: {data.total}\</h1\>;  
}

## **Client Component example**

"use client";

import { useState } from "react";

export default function QuantitySelector(): JSX.Element {  
 const \[quantity, setQuantity\] \= useState\<number\>(1);

 return (  
   \<button onClick={() \=\> setQuantity((prev) \=\> prev \+ 1)}\>  
     Quantity: {quantity}  
   \</button\>  
 );  
}

## **Interview answer**

Server Components are best for data fetching and static UI. Client Components are required when we need interactivity, browser APIs, state, effects, or event handlers.

---

# **16\. How Do You Fetch Data in Next.js?**

## **Definition**

In Next.js App Router, data can be fetched in Server Components using `fetch`, ORM/database calls, or async functions. The official docs say Server Components can fetch data using async I/O such as the `fetch` API or an ORM/database.

## **Server Component fetch**

// app/users/page.tsx

type User \= {  
 id: number;  
 name: string;  
};

async function getUsers(): Promise\<User\[\]\> {  
 const response \= await fetch("https\://jsonplaceholder.typicode.com/users");  
 return response.json();  
}

export default async function UsersPage(): Promise\<JSX.Element\> {  
 const users \= await getUsers();

 return (  
   \<div\>  
     {users.map((user) \=\> (  
       \<p key={user.id}\>{user.name}\</p\>  
     ))}  
   \</div\>  
 );  
}

## **Client Component fetch**

"use client";

import { useEffect, useState } from "react";

type User \= {  
 id: number;  
 name: string;  
};

export default function UsersClient(): JSX.Element {  
 const \[users, setUsers\] \= useState\<User\[\]\>(\[\]);

 useEffect(() \=\> {  
   async function fetchUsers(): Promise\<void\> {  
     const response \= await fetch("/api/users");  
     const data: User\[\] \= await response.json();  
     setUsers(data);  
   }

   fetchUsers();  
 }, \[\]);

 return (  
   \<div\>  
     {users.map((user) \=\> (  
       \<p key={user.id}\>{user.name}\</p\>  
     ))}  
   \</div\>  
 );  
}

## **Interview answer**

In App Router, I prefer fetching data in Server Components when possible because it avoids unnecessary client JavaScript and improves performance. For interactive client-only data, I fetch inside Client Components using `useEffect` or a library like React Query/SWR.

---

# **17\. How Do You Improve Performance in Next.js?**

## **Definition**

Next.js performance improvement means reducing JavaScript, optimizing rendering, caching pages/data, optimizing images/fonts/scripts, and using the correct rendering strategy. Next.js highlights built-in optimizations like Image, Font, and Script optimization, plus server/client rendering and ISR.

## **Real-life scenario**

For an ecommerce website, performance directly affects SEO, conversion rate, and user experience. A slow product page can reduce sales.

## **Practical checklist**

### **1\. Use Server Components by default**

export default async function ProductPage(): Promise\<JSX.Element\> {  
 const data \= await fetch("https\://dummyjson.com/products/1");  
 const product \= await data.json();

 return \<h1\>{product.title}\</h1\>;  
}

Use Client Components only when needed.

---

### **2\. Use `next/image`**

import Image from "next/image";

\<Image  
 src="/product.jpg"  
 alt="Product"  
 width={500}  
 height={500}  
/\>;

This helps with image size, lazy loading, and layout stability.

---

### **3\. Use ISR for semi-dynamic pages**

fetch("https\://api.example.com/products", {  
 next: {  
   revalidate: 60,  
 },  
});  
---

### **4\. Avoid unnecessary Client Components**

Do not put `"use client"` at the top of large pages unless required.

---

### **5\. Dynamic import heavy components**

import dynamic from "next/dynamic";

const Chart \= dynamic(() \=\> import("./Chart"), {  
 ssr: false,  
});  
---

### **6\. Use pagination instead of rendering huge lists**

const pageSize \= 10;  
const page \= 1;  
---

### **7\. Cache data properly**

Use static rendering, ISR, or server-side cache depending on freshness need.

---

### **8\. Avoid hydration errors**

Do not use `Date`, `Math.random`, `window`, or `localStorage` directly in server-rendered markup.

## **Interview answer**

I improve Next.js performance by using Server Components, choosing the right rendering strategy, optimizing images with `next/image`, using ISR or caching, reducing client-side JavaScript, lazy-loading heavy components, avoiding hydration mismatches, paginating large data, and analyzing bundle size.

# **1\. What are semantic HTML tags?**

## **Definition**

Semantic HTML tags clearly describe the meaning of the content inside them.

Instead of using only generic tags like:

\<div\>\</div\>

we use meaningful tags like:

\<header\>\</header\>  
\<nav\>\</nav\>  
\<main\>\</main\>  
\<section\>\</section\>  
\<article\>\</article\>  
\<footer\>\</footer\>

## **Real-life scenario**

Think of a newspaper. It has a headline, article body, author section, sidebar, and footer. Semantic HTML gives the same structure to a webpage.

## **Example**

\<header\>  
 \<h1\>My Blog\</h1\>  
\</header\>

\<nav\>  
 \<a href="/home"\>Home\</a\>  
 \<a href="/about"\>About\</a\>  
\</nav\>

\<main\>  
 \<article\>  
   \<h2\>HTML Interview Questions\</h2\>  
   \<p\>This article explains common HTML questions.\</p\>  
 \</article\>  
\</main\>

\<footer\>  
 \<p\>Copyright 2026\</p\>  
\</footer\>

## **Interview answer**

Semantic HTML tags describe the purpose of content. They improve readability, SEO, accessibility, and maintainability. Examples are `header`, `nav`, `main`, `section`, `article`, `aside`, and `footer`.

---

# **2\. Difference between `div`, `section`, `article`, and `main`**

## **`div`**

`div` is a generic container. It has no semantic meaning.

\<div class="card"\>  
 \<h2\>Product Name\</h2\>  
 \<p\>Product description\</p\>  
\</div\>

Use `div` mainly for styling or layout.

---

## **`section`**

`section` is used for a meaningful group of related content.

\<section\>  
 \<h2\>Features\</h2\>  
 \<p\>Our app provides fast performance and security.\</p\>  
\</section\>

Use it when the block has a heading and represents a page section.

---

## **`article`**

`article` is used for independent content that can stand alone.

\<article\>  
 \<h2\>How to Learn HTML\</h2\>  
 \<p\>This blog post explains HTML basics.\</p\>  
\</article\>

Examples: blog post, news article, comment, forum post.

---

## **`main`**

`main` represents the main content of the page. There should usually be only one `main` tag per page.

\<main\>  
 \<h1\>Dashboard\</h1\>  
 \<p\>Welcome to your dashboard.\</p\>  
\</main\>

## **Interview answer**

`div` is non-semantic and used for layout. `section` groups related content. `article` represents independent reusable content. `main` contains the primary page content.

---

# **3\. What is accessibility?**

## **Definition**

Accessibility means making websites usable for everyone, including people with disabilities.

This includes users who depend on:

Screen readers  
Keyboard navigation  
Voice control  
High contrast mode  
Captions  
Alternative text

## **Real-life scenario**

A blind user may use a screen reader to read a webpage. If images do not have `alt` text or buttons are not properly labeled, the user cannot understand the page.

## **Example**

Bad:

\<img src="profile.jpg"\>  
\<button\>\</button\>

Good:

\<img src="profile.jpg" alt="User profile picture"\>

\<button type="button"\>  
 Submit Form  
\</button\>

## **Interview answer**

Accessibility means building websites that can be used by all users, including users with visual, motor, hearing, or cognitive disabilities. We improve accessibility by using semantic HTML, proper labels, alt text, keyboard support, correct heading structure, and ARIA when needed.

---

# **4\. What are ARIA attributes?**

## **Definition**

ARIA means **Accessible Rich Internet Applications**. ARIA attributes give extra accessibility information to assistive technologies like screen readers.

## **Real-life scenario**

If you build a custom dropdown using `div` instead of native `select`, screen readers may not understand it. ARIA helps explain the role and state of that custom component.

## **Example**

\<button  
 aria-expanded="false"  
 aria-controls="menu"  
\>  
 Open Menu  
\</button\>

\<ul id="menu" hidden\>  
 \<li\>Profile\</li\>  
 \<li\>Settings\</li\>  
 \<li\>Logout\</li\>  
\</ul\>

## **Common ARIA attributes**

aria-label  
aria-labelledby  
aria-hidden  
aria-expanded  
aria-controls  
aria-describedby

## **Example with `aria-label`**

\<button aria-label="Close modal"\>  
 X  
\</button\>

This tells the screen reader that the button closes the modal.

## **Interview answer**

ARIA attributes are used to improve accessibility when native HTML is not enough. They help screen readers understand roles, labels, states, and relationships. However, semantic HTML should be preferred before using ARIA.

---

# **5\. Difference between `id` and `class`**

## **`id`**

An `id` is unique on a page.

\<h1 id="main-title"\>Welcome\</h1\>

Use `id` when one specific element needs to be targeted.

---

## **`class`**

A `class` can be reused on multiple elements.

\<p class="text-red"\>Error message\</p\>  
\<span class="text-red"\>Required field\</span\>

Use `class` for styling multiple elements.

## **Real-life scenario**

In a school, a roll number is like an `id`: unique for one student.

A class name like “Grade 10” is like a `class`: many students can belong to it.

## **Interview answer**

`id` uniquely identifies one element, while `class` can be shared by multiple elements. `id` has higher CSS specificity than `class`, but for styling, classes are generally preferred.

---

# **6\. What is the purpose of meta tags?**

## **Definition**

Meta tags provide metadata about the HTML page. Metadata is information about the page, not directly visible on the page.

They are placed inside the `<head>` tag.

## **Example**

\<head\>  
 \<meta charset="UTF-8"\>  
 \<meta name="description" content="HTML interview questions and answers"\>  
 \<meta name="viewport" content="width=device-width, initial-scale=1.0"\>  
\</head\>

## **Real-life scenario**

Search engines and browsers use meta tags to understand page description, character encoding, mobile responsiveness, and indexing behavior.

## **Important meta tags**

\<meta charset="UTF-8"\>

Defines character encoding.

\<meta name="viewport" content="width=device-width, initial-scale=1.0"\>

Makes the page responsive on mobile.

\<meta name="description" content="Learn HTML interview questions"\>

Helps search engines understand the page.

## **Interview answer**

Meta tags provide information about the page to browsers, search engines, and social platforms. They help with SEO, responsiveness, character encoding, and page previews.

---

# **7\. Difference between `script`, `async`, and `defer`**

## **Normal script**

\<script src="app.js"\>\</script\>

The browser stops parsing HTML, downloads the script, executes it, then continues parsing.

This can block page loading.

---

## **`async`**

\<script src="analytics.js" async\>\</script\>

The script downloads in parallel and executes as soon as it is ready.

Order is not guaranteed.

## **Real-life scenario**

Use `async` for independent scripts like analytics or ads.

---

## **`defer`**

\<script src="app.js" defer\>\</script\>

The script downloads in parallel but executes only after HTML parsing is complete.

Order is preserved.

## **Real-life scenario**

Use `defer` for your main JavaScript file that depends on the DOM.

## **Interview answer**

A normal script blocks HTML parsing. `async` downloads in parallel and executes immediately when ready, so order is not guaranteed. `defer` downloads in parallel but executes after HTML parsing, preserving order.

---

# **8\. What is `localStorage`?**

## **Definition**

`localStorage` is browser storage that stores key-value data with no automatic expiry.

The data remains even after the browser is closed and reopened.

## **Real-life scenario**

A website can store theme preference like dark mode or light mode.

## **Example**

\<script\>  
 localStorage.setItem("theme", "dark");

 const theme \= localStorage.getItem("theme");

 console.log(theme); // dark

 localStorage.removeItem("theme");  
\</script\>

## **TypeScript-style example**

localStorage.setItem("userTheme", "dark");

const userTheme: string \| null \= localStorage.getItem("userTheme");

console.log(userTheme);

## **Interview answer**

`localStorage` is used to store small amounts of data in the browser permanently until manually removed. It is commonly used for theme, preferences, filters, or non-sensitive user settings.

Important: do not store passwords, tokens, or highly sensitive data in `localStorage`.

---

# **9\. `localStorage` vs `sessionStorage` vs Cookies**

## **Comparison**

| Feature | localStorage | sessionStorage | Cookies |
| ----- | ----- | ----- | ----- |
| Expiry | No automatic expiry | Ends when tab closes | Can set expiry |
| Sent to server | No | No | Yes, with requests |
| Storage size | Larger | Larger | Small |
| Best for | Preferences | Temporary tab data | Auth/session tracking |
| Accessible by JS | Yes | Yes | Yes, unless HttpOnly |

## **`localStorage`**

localStorage.setItem("theme", "dark");

Used for long-term browser data.

---

## **`sessionStorage`**

sessionStorage.setItem("formStep", "2");

Used for temporary tab-level data.

---

## **Cookies**

\<script\>  
 document.cookie \= "language=en; max-age=3600; path=/";  
\</script\>

Used for data that may need to be sent to the server.

## **Real-life scenario**

Use:

localStorage → dark mode preference  
sessionStorage → multi-step form progress in one tab  
cookies → logged-in session

## **Interview answer**

`localStorage` persists until manually cleared. `sessionStorage` lasts only for the browser tab session. Cookies can have expiry and are sent to the server with requests, so they are often used for authentication and tracking.

---

# **10\. What are Web Workers?**

## **Definition**

Web Workers allow JavaScript to run in a background thread without blocking the main UI thread.

## **Real-life scenario**

If a page needs to process a huge file or perform heavy calculation, doing it on the main thread can freeze the UI. A Web Worker runs that task separately.

## **Example**

### **`worker.js`**

self.onmessage \= function (event) {  
 const number \= event.data;

 let result \= 0;

 for (let i \= 0; i \< number; i++) {  
   result \+= i;  
 }

 self.postMessage(result);  
};

### **Main file**

\<script\>  
 const worker \= new Worker("worker.js");

 worker.postMessage(100000000);

 worker.onmessage \= function (event) {  
   console.log("Result:", event.data);  
 };  
\</script\>

## **Interview answer**

Web Workers let us run JavaScript in the background, separate from the main UI thread. They are useful for heavy calculations, file processing, image processing, or large data operations without freezing the page.

---

# **11\. What is the `canvas` element?**

## **Definition**

The `<canvas>` element is used to draw graphics using JavaScript.

It can draw:

Shapes  
Charts  
Games  
Animations  
Image editing  
Signatures

## **Real-life scenario**

An online signature pad or drawing board can be built using canvas.

## **Example**

\<canvas id="myCanvas" width="300" height="150"\>\</canvas\>

\<script\>  
 const canvas \= document.getElementById("myCanvas");  
 const ctx \= canvas.getContext("2d");

 ctx.fillStyle \= "red";  
 ctx.fillRect(20, 20, 100, 50);  
\</script\>

## **TypeScript-style example**

const canvas \= document.getElementById("myCanvas") as HTMLCanvasElement;  
const ctx \= canvas.getContext("2d");

if (ctx) {  
 ctx.fillStyle \= "red";  
 ctx.fillRect(20, 20, 100, 50);  
}

## **Interview answer**

The `canvas` element provides a drawing area in HTML. JavaScript is used to draw graphics, animations, charts, games, or image-based features on it.

---

# **12\. What is Lazy Loading in HTML?**

## **Definition**

Lazy loading means loading resources only when they are needed, usually when they come near the viewport.

## **Real-life scenario**

If a page has 100 images, loading all images immediately makes the page slow. Lazy loading loads images only when the user scrolls near them.

## **Example**

\<img  
 src="product.jpg"  
 alt="Product image"  
 loading="lazy"  
\>

## **For iframe**

\<iframe  
 src="https\://example.com"  
 loading="lazy"  
\>\</iframe\>

## **Interview answer**

Lazy loading delays loading images or iframes until they are needed. It improves initial page load time, reduces bandwidth usage, and improves performance.

---

# **13\. How do forms work in HTML?**

## **Definition**

HTML forms collect user input and submit it to a server or handle it with JavaScript.

## **Basic form**

\<form action="/submit" method="POST"\>  
 \<label for="email"\>Email\</label\>  
 \<input id="email" name="email" type="email"\>

 \<button type="submit"\>Submit\</button\>  
\</form\>

## **Important parts**

\<form\>

Wraps form fields.

action="/submit"

Defines where data should be sent.

method="POST"

Defines how data is sent.

name="email"

This key is submitted with the form value.

## **Real-life scenario**

Login forms, signup forms, contact forms, payment forms, and search forms all use HTML forms.

## **GET vs POST**

\<form action="/search" method="GET"\>

GET sends data in the URL. Good for search.

\<form action="/login" method="POST"\>

POST sends data in the request body. Good for login/signup.

## **Interview answer**

HTML forms collect user input using fields like `input`, `select`, and `textarea`. On submission, the data is sent to the URL in the `action` attribute using the HTTP method defined in `method`.

---

# **14\. What are input validation attributes?**

## **Definition**

Input validation attributes are HTML attributes that validate form input before submission.

## **Common validation attributes**

required  
minlength  
maxlength  
min  
max  
pattern  
type  
step

## **Example**

\<form\>  
 \<label for="email"\>Email\</label\>  
 \<input  
   id="email"  
   name="email"  
   type="email"  
   required  
 \>

 \<label for="password"\>Password\</label\>  
 \<input  
   id="password"  
   name="password"  
   type="password"  
   minlength="8"  
   required  
 \>

 \<label for="age"\>Age\</label\>  
 \<input  
   id="age"  
   name="age"  
   type="number"  
   min="18"  
   max="60"  
 \>

 \<button type="submit"\>Register\</button\>  
\</form\>

## **Pattern example**

\<input  
 type="text"  
 name="username"  
 pattern="\[A-Za-z0-9\]{4,10}"  
 required  
\>

This allows only letters and numbers between 4 and 10 characters.

## **Real-life scenario**

A signup form should not allow empty email, weak password, or invalid age.

## **Interview answer**

Input validation attributes help validate user input directly in HTML before form submission. Examples are `required`, `type="email"`, `minlength`, `maxlength`, `min`, `max`, and `pattern`.

Important: HTML validation improves user experience, but server-side validation is still necessary for security.

---

# **15\. How do you improve page SEO with HTML?**

## **Definition**

SEO means Search Engine Optimization. HTML improves SEO by making page content understandable to search engines.

## **Real-life scenario**

If you write a blog or product page, search engines need to understand the title, description, headings, images, and structure.

## **SEO improvements**

### **1\. Use proper title**

\<title\>HTML Interview Questions for Frontend Developers\</title\>  
---

### **2\. Use meta description**

\<meta  
 name="description"  
 content="Learn important HTML interview questions with examples."  
\>  
---

### **3\. Use semantic tags**

\<main\>  
 \<article\>  
   \<h1\>HTML Interview Questions\</h1\>  
   \<p\>These questions are useful for frontend interviews.\</p\>  
 \</article\>  
\</main\>  
---

### **4\. Use correct heading structure**

\<h1\>Main Page Title\</h1\>  
\<h2\>Section Title\</h2\>  
\<h3\>Subsection Title\</h3\>

Do not use headings only for font size.

---

### **5\. Add alt text to images**

\<img  
 src="html-guide.png"  
 alt="HTML semantic structure example"  
\>  
---

### **6\. Use descriptive links**

Bad:

\<a href="/html-guide"\>Click here\</a\>

Good:

\<a href="/html-guide"\>Read the HTML interview guide\</a\>  
---

### **7\. Use canonical URL**

\<link rel="canonical" href="https\://example.com/html-interview-questions"\>  
---

### **8\. Use Open Graph tags for social sharing**

\<meta property="og:title" content="HTML Interview Questions"\>  
\<meta property="og:description" content="Prepare for frontend interviews."\>  
\<meta property="og:image" content="https\://example.com/html.png"\>

## **Interview answer**

I improve SEO with HTML by using proper `title`, meta description, semantic tags, correct heading hierarchy, alt text for images, descriptive links, canonical URLs, and structured content. This helps search engines understand and rank the page better.

---

# **Quick HTML Interview Revision**

Semantic HTML improves meaning, SEO, accessibility, and maintainability.

div \= generic container.  
section \= related content group.  
article \= independent content.  
main \= primary page content.

Accessibility means making websites usable for everyone.  
ARIA helps assistive technologies understand custom UI.

localStorage persists data.  
sessionStorage lasts for tab session.  
cookies can be sent to server.

async executes when ready.  
defer executes after HTML parsing.

SEO improves with title, meta description, headings, semantic tags, alt text, and descriptive links.

# **1\. Explain CSS Box Model**

## **Definition**

The CSS box model describes how every HTML element is treated as a rectangular box.

Each box has four parts:

Content → Padding → Border → Margin

## **Real-life scenario**

Think of a product package:

Product itself \= content  
Foam around product \= padding  
Box boundary \= border  
Space between boxes \= margin

## **Example**

.card {  
 width: 300px;  
 padding: 20px;  
 border: 2px solid black;  
 margin: 16px;  
}

By default:

Actual width \= width \+ padding \+ border  
Actual width \= 300 \+ 40 \+ 4 \= 344px

## **Better approach**

\* {  
 box-sizing: border-box;  
}

Now width includes content, padding, and border.

## **Interview answer**

The CSS box model defines how element size is calculated using content, padding, border, and margin. `box-sizing: border-box` is commonly used because it makes layout calculation easier.

---

# **2\. Difference Between `inline`, `block`, and `inline-block`**

## **`block`**

A block element starts on a new line and takes full available width.

div {  
 display: block;  
}

Examples:

\<div\>\</div\>  
\<p\>\</p\>  
\<section\>\</section\>

## **`inline`**

An inline element stays in the same line and takes only required width.

span {  
 display: inline;  
}

Examples:

\<span\>\</span\>  
\<a\>\</a\>  
\<strong\>\</strong\>

Width and height do not work properly on inline elements.

## **`inline-block`**

`inline-block` stays in the same line but allows width and height.

.button {  
 display: inline-block;  
 width: 120px;  
 height: 40px;  
}

## **Real-life scenario**

Navbar links are often `inline` or `inline-block` because they appear side by side.

## **Interview answer**

`block` elements take full width and start on a new line. `inline` elements stay in the same line and take only content width. `inline-block` behaves like inline but supports width, height, margin, and padding properly.

---

# **3\. Difference Between `relative`, `absolute`, `fixed`, and `sticky`**

## **`relative`**

Element stays in normal flow but can be moved relative to its original position.

.box {  
 position: relative;  
 top: 10px;  
 left: 20px;  
}

## **`absolute`**

Element is removed from normal flow and positioned relative to the nearest positioned parent.

.parent {  
 position: relative;  
}

.child {  
 position: absolute;  
 top: 0;  
 right: 0;  
}

## **`fixed`**

Element is positioned relative to the browser viewport. It stays fixed even when scrolling.

.chat-button {  
 position: fixed;  
 bottom: 20px;  
 right: 20px;  
}

## **`sticky`**

Element behaves normally until a scroll position is reached, then it sticks.

.header {  
 position: sticky;  
 top: 0;  
}

## **Real-life scenario**

relative → move badge slightly  
absolute → notification count inside icon  
fixed → floating WhatsApp button  
sticky → navbar sticks at top while scrolling

## **Interview answer**

`relative` moves an element from its normal position. `absolute` positions it relative to the nearest positioned ancestor. `fixed` keeps it fixed to the viewport. `sticky` behaves like relative until it reaches a scroll threshold, then becomes fixed.

---

# **4\. Flexbox vs Grid**

## **Definition**

Flexbox is mainly for **one-dimensional layouts**.

Grid is mainly for **two-dimensional layouts**.

Flexbox → row OR column  
Grid → row AND column

## **Flexbox example**

.navbar {  
 display: flex;  
 justify-content: space-between;  
 align-items: center;  
}

Best for:

Navbar  
Button group  
Card actions  
Horizontal alignment

## **Grid example**

.product-grid {  
 display: grid;  
 grid-template-columns: repeat(3, 1fr);  
 gap: 16px;  
}

Best for:

Dashboard layout  
Image gallery  
Product listing  
Page structure

## **Real-life scenario**

Use Flexbox for arranging items in a navbar.

Use Grid for arranging products in rows and columns.

## **Interview answer**

Flexbox is best for one-dimensional alignment, either row or column. Grid is best for two-dimensional layouts where we need rows and columns together.

---

# **5\. How Does `z-index` Work?**

## **Definition**

`z-index` controls the stacking order of positioned elements on the z-axis.

Higher `z-index` appears above lower `z-index`.

## **Example**

.modal {  
 position: fixed;  
 z-index: 1000;  
}

.dropdown {  
 position: absolute;  
 z-index: 100;  
}

The modal appears above the dropdown.

## **Important rule**

`z-index` works only on positioned elements:

position: relative;  
position: absolute;  
position: fixed;  
position: sticky;

## **Real-life scenario**

A modal should appear above the full page. A dropdown should appear above a card but below a modal.

## **Interview answer**

`z-index` controls which element appears on top. It works on positioned elements and is affected by stacking context. Higher `z-index` appears above lower `z-index`.

---

# **6\. What is Specificity?**

## **Definition**

Specificity decides which CSS rule wins when multiple rules target the same element.

## **Specificity order**

Inline style \> ID \> Class / Attribute / Pseudo-class \> Element

## **Example**

p {  
 color: blue;  
}

.text {  
 color: green;  
}

\#title {  
 color: red;  
}  
\<p id="title" class="text"\>Hello\</p\>

Result:

red

Because ID has higher specificity.

## **Specificity score**

inline style  → highest  
\#id           → strong  
.class        → medium  
element       → low

## **Real-life scenario**

If a button color is not changing, it may be because another selector has higher specificity.

## **Interview answer**

Specificity is the priority system CSS uses to decide which style applies. Inline styles have the highest priority, followed by IDs, classes, and then element selectors.

---

# **7\. Difference Between `em`, `rem`, `%`, `px`, `vh`, `vw`**

## **`px`**

Fixed unit.

.box {  
 width: 200px;  
}

Good for borders, icons, small fixed sizes.

---

## **`em`**

Relative to the parent element’s font size.

.parent {  
 font-size: 20px;  
}

.child {  
 font-size: 2em; /\* 40px \*/  
}  
---

## **`rem`**

Relative to root HTML font size.

html {  
 font-size: 16px;  
}

.title {  
 font-size: 2rem; /\* 32px \*/  
}  
---

## **`%`**

Relative to parent size.

.box {  
 width: 50%;  
}  
---

## **`vh`**

Relative to viewport height.

.hero {  
 height: 100vh;  
}  
---

## **`vw`**

Relative to viewport width.

.full-width {  
 width: 100vw;  
}

## **Real-life scenario**

px → border, icon size  
rem → font size  
% → responsive width  
vh → full screen hero section  
vw → full viewport width

## **Interview answer**

`px` is fixed. `em` depends on parent font size. `rem` depends on root font size. `%` depends on parent size. `vh` depends on viewport height. `vw` depends on viewport width.

---

# **8\. How Do Media Queries Work?**

## **Definition**

Media queries apply CSS based on screen size, device type, orientation, or other conditions.

## **Example**

.container {  
 display: grid;  
 grid-template-columns: repeat(3, 1fr);  
}

@media (max-width: 768px) {  
 .container {  
   grid-template-columns: 1fr;  
 }  
}

On desktop, it shows 3 columns.  
 On mobile, it shows 1 column.

## **Real-life scenario**

A product grid may show:

Desktop → 4 columns  
Tablet → 2 columns  
Mobile → 1 column

## **Interview answer**

Media queries allow us to write responsive CSS by applying different styles based on screen width, height, orientation, or device features.

---

# **9\. How Do You Make a Responsive Layout?**

## **Definition**

A responsive layout adjusts automatically across desktop, tablet, and mobile screens.

## **Practical techniques**

### **1\. Use flexible units**

.container {  
 width: 90%;  
 max-width: 1200px;  
}

### **2\. Use Flexbox**

.cards {  
 display: flex;  
 flex-wrap: wrap;  
 gap: 16px;  
}

### **3\. Use CSS Grid**

.grid {  
 display: grid;  
 grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));  
 gap: 16px;  
}

### **4\. Use media queries**

@media (max-width: 600px) {  
 .sidebar {  
   display: none;  
 }  
}

### **5\. Use responsive images**

img {  
 max-width: 100%;  
 height: auto;  
}

## **Real-life scenario**

An ecommerce page should show multiple products in a row on desktop, but one product per row on mobile.

## **Interview answer**

I make layouts responsive using flexible units, Flexbox, Grid, media queries, responsive images, and mobile-first design.

---

# **10\. What Are Pseudo-classes?**

## **Definition**

Pseudo-classes select elements based on state or position.

They start with one colon:

:hover  
:focus  
:first-child  
:nth-child()  
:disabled  
:checked

## **Example**

button:hover {  
 background-color: black;  
 color: white;  
}

input:focus {  
 border-color: blue;  
}

## **Real-life scenario**

When a user hovers over a button, its color changes. When an input is focused, its border becomes highlighted.

## **More examples**

li:first-child {  
 font-weight: bold;  
}

li:nth-child(odd) {  
 background-color: \#f5f5f5;  
}

## **Interview answer**

Pseudo-classes style elements based on state, user interaction, or position. Examples include `:hover`, `:focus`, `:first-child`, `:nth-child`, `:checked`, and `:disabled`.

---

# **11\. What Are Pseudo-elements?**

## **Definition**

Pseudo-elements style a specific part of an element.

They usually use double colon:

::before  
::after  
::first-letter  
::first-line  
::placeholder

## **Example**

.badge::before {  
 content: "★ ";  
}

p::first-letter {  
 font-size: 32px;  
 font-weight: bold;  
}

## **Real-life scenario**

Adding an icon before text without adding extra HTML.

.required::after {  
 content: " \*";  
 color: red;  
}  
\<label class="required"\>Email\</label\>

## **Interview answer**

Pseudo-elements style specific parts of an element or insert virtual content. Examples are `::before`, `::after`, `::first-letter`, `::first-line`, and `::placeholder`.

---

# **12\. Difference Between CSS Animation and Transition**

## **Transition**

A transition changes a property smoothly from one state to another.

.button {  
 background-color: blue;  
 transition: background-color 0.3s ease;  
}

.button:hover {  
 background-color: red;  
}

Transition needs a trigger like hover, focus, or class change.

---

## **Animation**

Animation can have multiple steps and can run automatically.

.loader {  
 width: 40px;  
 height: 40px;  
 border: 4px solid gray;  
 border-top-color: black;  
 border-radius: 50%;  
 animation: spin 1s linear infinite;  
}

@keyframes spin {  
 from {  
   transform: rotate(0deg);  
 }

 to {  
   transform: rotate(360deg);  
 }  
}

## **Real-life scenario**

Transition → button hover effect  
Animation → loading spinner

## **Interview answer**

A transition smoothly changes a property between two states and usually needs a trigger. An animation uses `@keyframes`, can have multiple steps, and can run automatically or repeatedly.

---

# **13\. What is BEM?**

## **Definition**

BEM stands for:

Block Element Modifier

It is a CSS naming convention that makes class names readable and maintainable.

## **Structure**

.block  
.block\_\_element  
.block--modifier

## **Example**

\<div class="card card--featured"\>  
 \<h2 class="card\_\_title"\>Premium Plan\</h2\>  
 \<button class="card\_\_button"\>Buy Now\</button\>  
\</div\>  
.card {  
 padding: 20px;  
}

.card\_\_title {  
 font-size: 24px;  
}

.card\_\_button {  
 background-color: blue;  
}

.card--featured {  
 border: 2px solid gold;  
}

## **Real-life scenario**

In a large project, random class names become hard to manage. BEM keeps naming predictable.

## **Interview answer**

BEM is a CSS naming methodology. It separates classes into block, element, and modifier. It improves readability, avoids conflicts, and makes CSS easier to maintain.

---

# **14\. What Are CSS Modules?**

## **Definition**

CSS Modules allow CSS classes to be scoped locally to a component.

This prevents class name conflicts.

## **Real-life scenario**

Two components may both have a class named `.title`. CSS Modules prevent styles from clashing.

## **Example**

/\* Button.module.css \*/

.button {  
 background-color: blue;  
 color: white;  
 padding: 10px 16px;  
}  
import styles from "./Button.module.css";

export function Button(): JSX.Element {  
 return \<button className={styles.button}\>Click Me\</button\>;  
}

The actual generated class name may become something like:

Button\_button\_\_a8d91

## **Interview answer**

CSS Modules scope CSS locally to a component. They help avoid global class conflicts and are commonly used in React and Next.js applications.

---

# **15\. What is Styled-components?**

## **Definition**

`styled-components` is a CSS-in-JS library. It allows writing CSS directly inside JavaScript or TypeScript components.

## **Real-life scenario**

A button component can have styles and logic in the same file.

## **Example**

import styled from "styled-components";

const Button \= styled.button\`  
 background-color: blue;  
 color: white;  
 padding: 10px 16px;  
 border: none;  
 border-radius: 6px;

 &:hover {  
   background-color: darkblue;  
 }  
\`;

export function App(): JSX.Element {  
 return \<Button\>Click Me\</Button\>;  
}

## **Props-based styling**

import styled from "styled-components";

type ButtonProps \= {  
 \$primary?: boolean;  
};

const Button \= styled.button\<ButtonProps\>\`  
 background-color: \${(props) \=\> (props.\$primary ? "blue" : "gray")};  
 color: white;  
\`;

## **Interview answer**

`styled-components` is a CSS-in-JS library that lets us write component-scoped styles inside JavaScript or TypeScript. It supports dynamic styling based on props and avoids global CSS conflicts.

---

# **16\. How Do You Center a Div?**

## **Best modern way: Flexbox**

.parent {  
 height: 100vh;  
 display: flex;  
 justify-content: center;  
 align-items: center;  
}  
\<div class="parent"\>  
 \<div class="child"\>Centered\</div\>  
\</div\>

## **Grid method**

.parent {  
 height: 100vh;  
 display: grid;  
 place-items: center;  
}

## **Absolute method**

.parent {  
 position: relative;  
 height: 100vh;  
}

.child {  
 position: absolute;  
 top: 50%;  
 left: 50%;  
 transform: translate(-50%, \-50%);  
}

## **Real-life scenario**

Centering login cards, modals, loaders, and empty-state messages.

## **Interview answer**

The easiest modern way to center a div both horizontally and vertically is using Flexbox with `justify-content: center` and `align-items: center`, or Grid with `place-items: center`.

---

# **17\. How Do You Create a Sticky Header?**

## **Definition**

A sticky header stays at the top when the user scrolls.

## **Example**

.header {  
 position: sticky;  
 top: 0;  
 z-index: 100;  
 background-color: white;  
}  
\<header class="header"\>  
 \<nav\>Navbar\</nav\>  
\</header\>

## **Real-life scenario**

Most dashboards and ecommerce websites keep navigation visible while scrolling.

## **Important notes**

For sticky to work:

top must be defined  
parent should not have problematic overflow  
z-index may be needed  
background should be set

## **Interview answer**

I create a sticky header using `position: sticky`, `top: 0`, a background color, and proper `z-index` so it remains visible while scrolling.

---

# **18\. How Do You Handle Browser Compatibility?**

## **Definition**

Browser compatibility means making sure a website works properly across different browsers like Chrome, Firefox, Safari, and Edge.

## **Practical ways**

### **1\. Use standard CSS**

Avoid experimental properties unless necessary.

### **2\. Use vendor prefixes when needed**

.box {  
 \-webkit-user-select: none;  
 user-select: none;  
}

### **3\. Use Autoprefixer**

Modern build tools can automatically add prefixes.

### **4\. Check browser support**

Use tools like Can I Use.

### **5\. Use fallbacks**

.container {  
 display: block;  
 display: grid;  
}

Older browsers use `block`; newer browsers use `grid`.

### **6\. Test on multiple browsers**

Do not test only in Chrome.

## **Real-life scenario**

A layout may look perfect in Chrome but break in Safari because of CSS support differences.

## **Interview answer**

I handle browser compatibility by using standard CSS, adding fallbacks, using Autoprefixer, checking browser support, avoiding unsupported features, and testing across browsers.

---

# **19\. How Do You Optimize CSS Performance?**

## **Definition**

CSS performance optimization means writing CSS that loads faster, renders faster, and is easier for the browser to process.

## **Practical techniques**

### **1\. Remove unused CSS**

Large unused CSS slows down page loading.

### **2\. Minify CSS**

Remove whitespace and comments in production.

### **3\. Avoid overly complex selectors**

Bad:

body div ul li a span {  
 color: red;  
}

Better:

.nav-link {  
 color: red;  
}

### **4\. Use efficient animations**

Prefer:

transform  
opacity

Avoid animating:

width  
height  
top  
left  
margin

Better animation:

.card {  
 transition: transform 0.3s ease;  
}

.card:hover {  
 transform: translateY(-4px);  
}

### **5\. Use critical CSS**

Load important above-the-fold CSS first.

### **6\. Avoid too many large CSS files**

Split CSS logically.

### **7\. Use CSS variables carefully**

Good for themes and reusable values.

:root {  
 \--primary-color: \#2563eb;  
}

## **Real-life scenario**

A landing page should load visible content fast. Heavy unused CSS can delay rendering.

## **Interview answer**

I optimize CSS by removing unused styles, minifying CSS, avoiding complex selectors, using efficient animations with `transform` and `opacity`, splitting CSS properly, and loading critical CSS early.

---

# **20\. What is Critical CSS?**

## **Definition**

Critical CSS is the minimum CSS required to render the visible part of the page above the fold.

## **Real-life scenario**

When a user opens a webpage, the top visible section should load quickly. Critical CSS helps show that part without waiting for the full CSS file.

## **Example**

For a homepage, critical CSS may include:

body {  
 margin: 0;  
 font-family: Arial, sans-serif;  
}

.header {  
 height: 64px;  
}

.hero {  
 min-height: 600px;  
 display: flex;  
 align-items: center;  
}

Non-critical CSS like footer, below-page cards, or modal styles can load later.

## **Why it matters**

Without critical CSS, the browser may wait for a large CSS file before painting the page.

With critical CSS:

Above-the-fold content appears faster.  
Page feels faster.  
Core Web Vitals improve.

## **Interview answer**

Critical CSS is the CSS needed to render the initially visible part of a page. It improves perceived performance by loading above-the-fold styles early and delaying non-critical CSS.

---

# **Quick CSS Interview Revision**

Box model \= content \+ padding \+ border \+ margin.

block \= full width and new line.  
inline \= same line and content width.  
inline-block \= same line but supports width and height.

relative \= moves from original position.  
absolute \= positioned relative to nearest positioned parent.  
fixed \= fixed to viewport.  
sticky \= sticks after scroll threshold.

Flexbox \= one-dimensional layout.  
Grid \= two-dimensional layout.

Specificity decides which CSS rule wins.  
z-index controls stacking order.

Pseudo-class \= state, like :hover.  
Pseudo-element \= part of element, like ::before.

Transition \= two-state smooth change.  
Animation \= keyframe-based movement.

Responsive layout \= flexible units \+ media queries \+ flex/grid \+ responsive images.

Critical CSS \= CSS needed for above-the-fold content.

# **1\. How do you improve page load speed?**

## **Definition**

Page load speed means how quickly the browser can download, parse, render, and make a page usable.

## **Real-life scenario**

For an ecommerce page, if the product image, price, and “Buy Now” button load slowly, users may leave before buying.

## **Practical ways**

1\. Reduce JavaScript bundle size  
2\. Lazy load heavy components  
3\. Optimize images  
4\. Use CDN  
5\. Minify CSS and JS  
6\. Remove unused code  
7\. Use caching  
8\. Reduce API calls  
9\. Use server-side rendering or static generation where useful  
10\. Preload important assets

## **Example: lazy load a heavy React component**

import React, { Suspense, lazy } from "react";

const HeavyChart \= lazy(() \=\> import("./HeavyChart"));

export default function Dashboard(): JSX.Element {  
 return (  
   \<div\>  
     \<h1\>Dashboard\</h1\>

     \<Suspense fallback={\<p\>Loading chart...\</p\>}\>  
       \<HeavyChart /\>  
     \</Suspense\>  
   \</div\>  
 );  
}

## **Interview answer**

I improve page load speed by reducing bundle size, optimizing images, lazy loading non-critical components, using caching and CDN, removing unused CSS/JS, minimizing render-blocking resources, and improving API response handling.

---

# **2\. What is Lighthouse?**

## **Definition**

Lighthouse is an open-source automated tool from Chrome that audits web pages for performance, accessibility, SEO, best practices, and more. It can be run in Chrome DevTools, from the command line, or through PageSpeed Insights.

## **Real-life scenario**

Before deploying a website, you can run Lighthouse to check whether the page is slow, inaccessible, missing SEO tags, or loading large JavaScript files.

## **What Lighthouse checks**

Performance  
Accessibility  
Best Practices  
SEO  
Progressive Web App checks

## **Interview answer**

Lighthouse is a tool used to audit frontend quality. It gives reports for performance, accessibility, SEO, and best practices, and also suggests improvements like reducing unused JavaScript, optimizing images, and improving Core Web Vitals.

---

# **3\. What is Core Web Vitals?**

## **Definition**

Core Web Vitals are Google’s main user-experience metrics for measuring page loading speed, responsiveness, and visual stability. The current Core Web Vitals are **LCP**, **INP**, and **CLS**.

## **Real-life scenario**

A page may “load” technically, but users may still feel it is bad if:

Main content appears late  
Button click responds slowly  
Layout jumps while reading

Core Web Vitals measure these real user problems.

## **Current metrics**

LCP → Loading performance  
INP → Interaction responsiveness  
CLS → Visual stability

## **Interview answer**

Core Web Vitals are performance metrics that measure user experience. LCP measures how fast main content loads, INP measures how quickly the page responds to interactions, and CLS measures unexpected layout shifts.

---

# **4\. Explain LCP, FID/INP, and CLS**

## **LCP — Largest Contentful Paint**

### **Definition**

LCP measures how long it takes for the largest visible content element to appear on the screen. This is usually a hero image, banner, heading, or large text block.

### **Real-life scenario**

On a product page, the main product image is often the LCP element. If that image loads slowly, the page feels slow.

### **How to improve LCP**

Optimize hero image  
Use CDN  
Preload important image/font  
Reduce server response time  
Avoid render-blocking CSS/JS  
Use SSR/SSG where useful  
\<link rel="preload" as="image" href="/hero.webp"\>  
---

## **FID — First Input Delay**

### **Definition**

FID measured the delay between a user’s first interaction and the browser’s ability to respond. However, **INP replaced FID as a Core Web Vital in March 2024**.

### **Interview note**

Some interviewers may still say FID because older materials mention it. You should say:

FID was the older responsiveness metric. Now INP is used.  
---

## **INP — Interaction to Next Paint**

### **Definition**

INP measures how responsive the page is across user interactions, not just the first one. It checks whether clicks, taps, and keyboard interactions update the UI quickly.

### **Real-life scenario**

If a user clicks “Add to Cart” and the button freezes for 2 seconds, INP will be poor.

### **How to improve INP**

Reduce long JavaScript tasks  
Split heavy work  
Avoid unnecessary re-renders  
Use web workers for heavy computation  
Debounce expensive input handlers  
Optimize event handlers  
---

## **CLS — Cumulative Layout Shift**

### **Definition**

CLS measures unexpected layout movement during page load.

### **Real-life scenario**

A user is about to click “Buy Now”, but an image loads above and pushes the button down. The user clicks the wrong button. That is bad CLS.

### **How to improve CLS**

Set width and height for images  
Reserve space for ads and banners  
Avoid injecting content above existing content  
Use font-display properly  
\<img src="/product.webp" width="400" height="400" alt="Product"\>

## **Interview answer**

LCP measures loading speed of the main visible content. FID was the old first-interaction delay metric, but INP has replaced it and measures overall interaction responsiveness. CLS measures unexpected layout shifts.

---

# **5\. How do you reduce bundle size?**

## **Definition**

Bundle size is the amount of JavaScript, CSS, and assets sent to the browser.

## **Real-life scenario**

If a landing page imports a large chart library even though the chart is not visible initially, users download unnecessary JavaScript.

## **Practical ways**

Use dynamic imports  
Remove unused dependencies  
Import only required functions  
Use tree shaking  
Split code by route  
Lazy load heavy components  
Analyze bundle size  
Avoid large utility libraries when native JS is enough

## **Bad example**

import \_ from "lodash";

const result \= \_.debounce(() \=\> {  
 console.log("Search");  
}, 500);

This may import more than needed depending on setup.

## **Better example**

import debounce from "lodash/debounce";

const result \= debounce(() \=\> {  
 console.log("Search");  
}, 500);

## **React lazy loading example**

import React, { lazy, Suspense } from "react";

const AdminPanel \= lazy(() \=\> import("./AdminPanel"));

export default function App(): JSX.Element {  
 return (  
   \<Suspense fallback={\<p\>Loading...\</p\>}\>  
     \<AdminPanel /\>  
   \</Suspense\>  
 );  
}

## **Interview answer**

I reduce bundle size by removing unused packages, using tree shaking, code splitting, lazy loading heavy components, importing only needed functions, and checking bundle analyzer reports.

---

# **6\. What is tree shaking?**

## **Definition**

Tree shaking is the process of removing unused code from the final production bundle.

## **Real-life scenario**

Suppose a utility file exports 20 functions, but your page uses only 2\. Tree shaking removes the unused 18 functions if the code is written in a tree-shakable way.

## **Example**

// mathUtils.ts

export function add(a: number, b: number): number {  
 return a \+ b;  
}

export function multiply(a: number, b: number): number {  
 return a \* b;  
}  
// app.ts

import { add } from "./mathUtils";

console.log(add(2, 3));

In production, the unused `multiply` function can be removed.

## **Interview answer**

Tree shaking removes unused exports from the final JavaScript bundle. It works best with ES modules using `import` and `export`.

---

# **7\. What is lazy loading?**

## **Definition**

Lazy loading means loading resources only when they are needed instead of loading everything at the start.

## **Real-life scenario**

A modal, chart, video player, or admin panel does not need to load on the first page render. It can be loaded when the user opens it.

## **Image lazy loading**

\<img src="/product.webp" alt="Product" loading="lazy"\>

## **React component lazy loading**

import React, { lazy, Suspense, useState } from "react";

const Modal \= lazy(() \=\> import("./Modal"));

export default function Page(): JSX.Element {  
 const \[isOpen, setIsOpen\] \= useState\<boolean\>(false);

 return (  
   \<div\>  
     \<button onClick={() \=\> setIsOpen(true)}\>Open Modal\</button\>

     {isOpen && (  
       \<Suspense fallback={\<p\>Loading modal...\</p\>}\>  
         \<Modal /\>  
       \</Suspense\>  
     )}  
   \</div\>  
 );  
}

## **Interview answer**

Lazy loading delays loading non-critical resources until they are needed. It improves initial load speed by reducing the amount of JavaScript, images, and assets loaded upfront.

---

# **8\. How do you optimize images?**

## **Definition**

Image optimization means reducing image size while keeping acceptable quality and loading images in the right format and size.

## **Real-life scenario**

A 5 MB hero image can make a page slow. Converting it to WebP or AVIF and serving the correct size can greatly improve load speed.

## **Practical ways**

Use WebP or AVIF  
Compress images  
Use responsive image sizes  
Lazy load below-the-fold images  
Set width and height  
Use CDN  
Preload important hero images  
Avoid using large images for small thumbnails

## **HTML example**

\<img  
 src="/product.webp"  
 width="400"  
 height="400"  
 alt="Product image"  
 loading="lazy"  
/\>

## **Responsive image example**

\<img  
 srcset="/image-400.webp 400w, /image-800.webp 800w"  
 sizes="(max-width: 600px) 400px, 800px"  
 src="/image-800.webp"  
 alt="Responsive product"  
/\>

## **Interview answer**

I optimize images by compressing them, using modern formats like WebP or AVIF, serving responsive sizes, lazy loading offscreen images, using CDN, and setting width and height to avoid layout shift.

---

# **9\. How do you debug performance using Chrome DevTools?**

## **Definition**

Chrome DevTools provides tools to analyze loading, rendering, JavaScript execution, memory usage, and network requests.

## **Real-life scenario**

If a page feels slow, DevTools helps find whether the issue is large JavaScript, slow API calls, render-blocking CSS, memory leak, or heavy re-renders.

## **Tools to use**

### **1\. Network tab**

Check:

Large JS/CSS files  
Slow API calls  
Image sizes  
Caching headers  
Waterfall blocking

### **2\. Performance tab**

Check:

Long tasks  
Main thread blocking  
Layout/recalculate style  
Paint time  
JavaScript execution

### **3\. Lighthouse tab**

Run automated audits.

### **4\. Memory tab**

Check memory leaks and detached DOM nodes.

### **5\. Coverage tab**

Check unused JavaScript and CSS.

## **Interview answer**

I use the Network tab to inspect file sizes and API calls, Performance tab to find long tasks and rendering bottlenecks, Lighthouse for audit suggestions, Memory tab for leaks, and Coverage tab to find unused CSS and JavaScript.

---

# **10\. How do you handle memory leaks in React?**

## **Definition**

A memory leak happens when memory is no longer needed but is still kept because some reference, listener, timer, subscription, or async task is not cleaned up.

## **Real-life scenario**

If a component starts an interval but does not clear it when unmounted, the interval keeps running even after the component is gone.

## **Common causes**

Uncleared setInterval or setTimeout  
Event listeners not removed  
WebSocket subscriptions not closed  
API response updating unmounted component  
Large cached objects not cleared

## **Bad example**

import { useEffect } from "react";

export default function Timer(): JSX.Element {  
 useEffect(() \=\> {  
   setInterval(() \=\> {  
     console.log("Running...");  
   }, 1000);  
 }, \[\]);

 return \<p\>Timer\</p\>;  
}

The interval is never cleared.

## **Good example**

import { useEffect } from "react";

export default function Timer(): JSX.Element {  
 useEffect(() \=\> {  
   const intervalId \= setInterval(() \=\> {  
     console.log("Running...");  
   }, 1000);

   return () \=\> {  
     clearInterval(intervalId);  
   };  
 }, \[\]);

 return \<p\>Timer\</p\>;  
}

## **API cleanup example**

import { useEffect, useState } from "react";

type User \= {  
 id: number;  
 name: string;  
};

export default function UserProfile(): JSX.Element {  
 const \[user, setUser\] \= useState\<User \| null\>(null);

 useEffect(() \=\> {  
   const controller \= new AbortController();

   async function fetchUser(): Promise\<void\> {  
     try {  
       const response \= await fetch("/api/user", {  
         signal: controller.signal,  
       });

       const data: User \= await response.json();  
       setUser(data);  
     } catch (error) {  
       if (error instanceof Error && error.name \!== "AbortError") {  
         console.error(error.message);  
       }  
     }  
   }

   fetchUser();

   return () \=\> {  
     controller.abort();  
   };  
 }, \[\]);

 return \<p\>{user?.name}\</p\>;  
}

## **Interview answer**

I prevent React memory leaks by cleaning timers, removing event listeners, aborting API calls, unsubscribing from sockets or observables, and avoiding storing unnecessary large data in long-lived state.

---

# **11\. What causes unnecessary re-rendering?**

## **Definition**

Unnecessary re-rendering happens when a React component renders again even though the UI output does not need to change.

## **Real-life scenario**

Typing in a search box causes the entire dashboard, chart, sidebar, and table to re-render even though only the search result needs to update.

## **Common causes**

State kept too high in component tree  
Parent re-rendering all children  
Inline object/function props  
Missing React.memo  
Context value changing too often  
Expensive calculations inside render  
Bad key usage

## **Bad example**

function Parent(): JSX.Element {  
 const user \= {  
   name: "Surya",  
 };

 return \<Child user={user} /\>;  
}

A new `user` object is created on every render.

## **Better example**

import { useMemo } from "react";

function Parent(): JSX.Element {  
 const user \= useMemo(() \=\> {  
   return {  
     name: "Surya",  
   };  
 }, \[\]);

 return \<Child user={user} /\>;  
}

## **Use `React.memo`**

import React from "react";

type ChildProps \= {  
 name: string;  
};

const Child \= React.memo(function Child({ name }: ChildProps): JSX.Element {  
 console.log("Child rendered");

 return \<p\>{name}\</p\>;  
});

export default Child;

## **Interview answer**

Unnecessary re-renders are caused by state updates, parent re-renders, new object/function references, overused context, and expensive calculations in render. I fix them using better state placement, `React.memo`, `useMemo`, `useCallback`, proper keys, and component splitting.

---

# **12\. How do you improve API response handling?**

## **Definition**

API response handling means managing loading, success, error, empty, retry, caching, and cancellation states properly.

## **Real-life scenario**

A user table should not show a blank screen while loading. It should show loader, error message, retry button, and empty state.

## **Practical example**

import { useEffect, useState } from "react";

type User \= {  
 id: number;  
 name: string;  
};

type ApiState\<T\> \= {  
 data: T \| null;  
 loading: boolean;  
 error: string \| null;  
};

export default function Users(): JSX.Element {  
 const \[state, setState\] \= useState\<ApiState\<User\[\]\>\>({  
   data: null,  
   loading: true,  
   error: null,  
 });

 useEffect(() \=\> {  
   const controller \= new AbortController();

   async function fetchUsers(): Promise\<void\> {  
     try {  
       setState({  
         data: null,  
         loading: true,  
         error: null,  
       });

       const response \= await fetch("/api/users", {  
         signal: controller.signal,  
       });

       if (\!response.ok) {  
         throw new Error("Failed to fetch users");  
       }

       const data: User\[\] \= await response.json();

       setState({  
         data,  
         loading: false,  
         error: null,  
       });  
     } catch (error) {  
       if (error instanceof Error && error.name \=== "AbortError") return;

       setState({  
         data: null,  
         loading: false,  
         error: error instanceof Error ? error.message : "Unknown error",  
       });  
     }  
   }

   fetchUsers();

   return () \=\> {  
     controller.abort();  
   };  
 }, \[\]);

 if (state.loading) return \<p\>Loading users...\</p\>;  
 if (state.error) return \<p\>Error: {state.error}\</p\>;  
 if (\!state.data?.length) return \<p\>No users found.\</p\>;

 return (  
   \<ul\>  
     {state.data.map((user) \=\> (  
       \<li key={user.id}\>{user.name}\</li\>  
     ))}  
   \</ul\>  
 );  
}

## **More improvements**

Use pagination  
Use caching  
Use debounce for search APIs  
Cancel stale requests  
Use optimistic updates when suitable  
Handle empty states  
Use retry logic  
Use proper error messages  
Avoid duplicate API calls

## **Interview answer**

I improve API handling by managing loading, error, success, and empty states, cancelling stale requests with `AbortController`, caching repeated data, using pagination, debouncing search APIs, and avoiding duplicate calls.

---

# **13\. What is caching?**

## **Definition**

Caching means storing data temporarily so future requests can be served faster without recomputing or refetching everything.

## **Real-life scenario**

If product categories rarely change, the browser or CDN can cache them instead of fetching from the server every time.

## **Types of caching**

Browser cache  
HTTP cache  
CDN cache  
Service worker cache  
In-memory cache  
API client cache  
LocalStorage/sessionStorage cache

## **HTTP cache example**

Cache-Control: public, max-age=31536000, immutable

Good for versioned static assets like:

main.abc123.js  
logo.abc123.webp

## **Simple frontend memory cache**

type User \= {  
 id: number;  
 name: string;  
};

const userCache \= new Map\<number, User\>();

async function getUser(id: number): Promise\<User\> {  
 if (userCache.has(id)) {  
   return userCache.get(id)\!;  
 }

 const response \= await fetch(\`/api/users/\${id}\`);  
 const user: User \= await response.json();

 userCache.set(id, user);

 return user;  
}

## **Interview answer**

Caching stores data or assets so they can be reused quickly. In frontend apps, caching can happen in the browser, CDN, service worker, memory, or API libraries. It improves performance and reduces server load.

---

# **14\. CDN usage in frontend apps**

## **Definition**

A CDN, or Content Delivery Network, serves assets from servers close to the user’s location.

## **Real-life scenario**

If a user in India loads a website hosted in the US, assets may be slow. With a CDN, images, CSS, and JS can be served from a nearby edge server.

## **What to put on CDN**

JavaScript bundles  
CSS files  
Images  
Fonts  
Videos  
Static HTML  
Downloadable files

## **Benefits**

Faster asset delivery  
Lower server load  
Better global performance  
Improved availability  
Better caching

## **Example asset URL**

\<img src="https\://cdn.example.com/images/product.webp" alt="Product"\>

## **Interview answer**

A CDN improves frontend performance by serving static assets from geographically closer servers. I use it for images, JS, CSS, fonts, and static files. It reduces latency, improves caching, and decreases load on the origin server.

---

# **15\. How do you monitor frontend errors?**

## **Definition**

Frontend error monitoring means collecting and tracking JavaScript errors, failed API calls, performance issues, and user-impacting bugs from real users.

## **Real-life scenario**

A page may work on your machine but fail for users in Safari or on slow mobile devices. Error monitoring helps detect these issues in production.

## **What to monitor**

JavaScript runtime errors  
Unhandled promise rejections  
API failures  
React rendering errors  
Performance metrics  
User session traces  
Source map stack traces

## **Basic global error tracking**

window.addEventListener("error", (event: ErrorEvent) \=\> {  
 console.error("Global error:", {  
   message: event.message,  
   source: event.filename,  
   line: event.lineno,  
   column: event.colno,  
 });  
});

window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) \=\> {  
 console.error("Unhandled promise rejection:", event.reason);  
});

## **React Error Boundary**

import React from "react";

type ErrorBoundaryState \= {  
 hasError: boolean;  
};

type ErrorBoundaryProps \= {  
 children: React.ReactNode;  
};

class ErrorBoundary extends React.Component\<  
 ErrorBoundaryProps,  
 ErrorBoundaryState  
\> {  
 constructor(props: ErrorBoundaryProps) {  
   super(props);

   this.state \= {  
     hasError: false,  
   };  
 }

 static getDerivedStateFromError(): ErrorBoundaryState {  
   return {  
     hasError: true,  
   };  
 }

 componentDidCatch(error: Error, info: React.ErrorInfo): void {  
   console.error("React error:", error, info);  
 }

 render(): React.ReactNode {  
   if (this.state.hasError) {  
     return \<p\>Something went wrong.\</p\>;  
   }

   return this.props.children;  
 }  
}

export default ErrorBoundary;

## **Tools commonly used**

Sentry  
Datadog  
New Relic  
LogRocket  
Bugsnag  
OpenTelemetry

## **Interview answer**

I monitor frontend errors using global error handlers, React Error Boundaries, logging tools like Sentry or Datadog, source maps for readable stack traces, API error tracking, and real-user performance monitoring.

---

# **Quick Front-end Performance Revision**

Page speed improves by reducing JS, optimizing images, caching, CDN, lazy loading, and removing unused code.

Lighthouse audits performance, accessibility, SEO, and best practices.

Core Web Vitals:  
LCP \= main content loading speed.  
INP \= interaction responsiveness.  
CLS \= layout stability.  
FID \= old responsiveness metric replaced by INP.

Bundle size reduces with code splitting, lazy loading, tree shaking, and dependency cleanup.

Tree shaking removes unused code.  
Lazy loading loads resources only when needed.

React memory leaks happen from uncleared timers, listeners, sockets, and stale API calls.

Unnecessary re-renders happen due to bad state placement, new object/function props, overused context, and missing memoization.

Caching stores data/assets for faster reuse.  
CDN serves static assets from closer servers.  
Frontend monitoring catches production errors and performance issues.

# **1\. Design a Reusable Component Library**

## **Problem meaning**

A reusable component library is a shared collection of UI components like buttons, inputs, modals, tables, dropdowns, cards, and forms that can be used across multiple frontend apps.

## **Real-life scenario**

In a large company, many teams build different dashboards. Without a shared component library, every team creates its own button, modal, and table, causing inconsistent UI.

## **Architecture approach**

Component Library  
│  
├── Foundations  
│   ├── colors  
│   ├── typography  
│   ├── spacing  
│   └── shadows  
│  
├── Basic Components  
│   ├── Button  
│   ├── Input  
│   ├── Checkbox  
│   └── Badge  
│  
├── Complex Components  
│   ├── Modal  
│   ├── Table  
│   ├── Dropdown  
│   └── DatePicker  
│  
├── Hooks  
│   ├── useDebounce  
│   ├── useClickOutside  
│   └── useMediaQuery  
│  
└── Documentation  
   └── Storybook

## **Practical implementation**

type ButtonVariant \= "primary" \| "secondary" \| "danger";

type ButtonProps \= {  
 children: React.ReactNode;  
 variant?: ButtonVariant;  
 disabled?: boolean;  
 onClick?: () \=\> void;  
};

export function Button({  
 children,  
 variant \= "primary",  
 disabled \= false,  
 onClick,  
}: ButtonProps): JSX.Element {  
 return (  
   \<button  
     disabled={disabled}  
     onClick={onClick}  
     className={\`btn btn-\${variant}\`}  
   \>  
     {children}  
   \</button\>  
 );  
}

## **Important design points**

Use TypeScript for strong props typing  
Use Storybook for documentation  
Use design tokens for colors and spacing  
Support accessibility  
Support dark mode  
Write unit tests  
Use semantic versioning  
Avoid business-specific logic

## **Interview answer**

I would design a reusable component library with design tokens, strongly typed React components, accessibility support, Storybook documentation, testing, and versioning. The library should contain generic UI components only, not business-specific logic.

---

# **2\. Design a Dashboard UI**

## **Problem meaning**

A dashboard UI displays key data, charts, tables, filters, and actions in one place.

## **Real-life scenario**

An admin dashboard may show total users, sales, revenue, alerts, recent activity, and reports.

## **Architecture approach**

Dashboard  
│  
├── Header  
├── Sidebar  
├── Filter Bar  
├── KPI Cards  
├── Charts  
├── Data Table  
├── Activity Feed  
└── Error / Loading / Empty States

## **Practical implementation structure**

src/  
├── features/  
│   └── dashboard/  
│       ├── components/  
│       │   ├── DashboardHeader.tsx  
│       │   ├── StatsCard.tsx  
│       │   ├── RevenueChart.tsx  
│       │   └── RecentActivity.tsx  
│       ├── hooks/  
│       │   └── useDashboardData.ts  
│       ├── services/  
│       │   └── dashboardApi.ts  
│       └── DashboardPage.tsx

## **Example component**

type StatsCardProps \= {  
 title: string;  
 value: string;  
 change?: string;  
};

function StatsCard({ title, value, change }: StatsCardProps): JSX.Element {  
 return (  
   \<section className="stats-card"\>  
     \<p\>{title}\</p\>  
     \<h2\>{value}\</h2\>  
     {change && \<span\>{change}\</span\>}  
   \</section\>  
 );  
}

## **Key concerns**

Responsive layout  
Role-based data visibility  
Skeleton loaders  
Error states  
Pagination for large tables  
Lazy loading charts  
Caching API data  
Accessibility for charts and tables

## **Interview answer**

I would design a dashboard using modular components like KPI cards, charts, filters, and tables. I would keep data fetching separate from UI, handle loading/error/empty states, support responsiveness, lazy-load heavy charts, and secure role-based sections.

---

# **3\. Design a Notification System**

## **Problem meaning**

A notification system shows important messages to users, such as success, error, warning, info, or real-time alerts.

## **Real-life scenario**

When a user saves a form, they see “Profile updated successfully.” When payment fails, they see an error notification.

## **Types of notifications**

Toast notifications  
In-app notification center  
Push notifications  
Email notifications  
Real-time notifications

## **Architecture approach**

Notification System  
│  
├── Notification Provider  
├── Notification Store  
├── Toast Component  
├── Notification Center  
├── Real-time Listener  
└── API Integration

## **Practical implementation**

type NotificationType \= "success" \| "error" \| "warning" \| "info";

type Notification \= {  
 id: string;  
 type: NotificationType;  
 message: string;  
};

type NotificationContextValue \= {  
 notifications: Notification\[\];  
 addNotification: (notification: Omit\<Notification, "id"\>) \=\> void;  
 removeNotification: (id: string) \=\> void;  
};  
function addNotification(message: string, type: NotificationType): void {  
 const notification: Notification \= {  
   id: crypto.randomUUID(),  
   message,  
   type,  
 };

 // Add to global notification state  
}

## **Important design points**

Auto-dismiss toast after timeout  
Allow manual close  
Support different types  
Avoid duplicate notifications  
Make notifications accessible with aria-live  
Store persistent notifications in backend  
Use WebSocket for real-time alerts

## **Accessibility example**

\<div role="status" aria-live="polite"\>  
 Profile updated successfully  
\</div\>

## **Interview answer**

I would design notifications using a global provider or store. Toasts would be temporary, while notification center items would be persistent. I would support success, error, warning, and info types, real-time updates using WebSocket if needed, and accessibility using `aria-live`.

---

# **4\. Design a Login/Authentication Flow**

## **Problem meaning**

Authentication flow manages user login, logout, session storage, protected routes, and token handling.

## **Real-life scenario**

A user logs in with email and password. After successful login, they access a dashboard. If not logged in, they are redirected to login.

## **Architecture approach**

Auth Flow  
│  
├── Login Page  
├── Auth API Service  
├── Token / Session Storage  
├── Auth Context or Store  
├── Protected Routes  
├── Role-based Redirect  
└── Logout Flow

## **Practical flow**

1\. User enters email/password  
2\. Frontend validates form  
3\. API request sent to backend  
4\. Backend verifies credentials  
5\. Backend returns session/token  
6\. Frontend stores auth state  
7\. User is redirected to dashboard  
8\. Protected routes check auth state

## **Example auth type**

type User \= {  
 id: string;  
 name: string;  
 email: string;  
 role: "admin" \| "manager" \| "user";  
};

type AuthState \= {  
 user: User \| null;  
 isAuthenticated: boolean;  
 loading: boolean;  
};

## **Protected route logic**

function ProtectedRoute({  
 isAuthenticated,  
 children,  
}: {  
 isAuthenticated: boolean;  
 children: React.ReactNode;  
}): JSX.Element {  
 if (\!isAuthenticated) {  
   return \<p\>Please login first\</p\>;  
 }

 return \<\>{children}\</\>;  
}

## **Important security points**

Prefer HttpOnly secure cookies for tokens  
Do not store sensitive tokens in localStorage if avoidable  
Handle token expiry  
Handle logout properly  
Protect routes on frontend and backend  
Show proper loading state while checking session

## **Interview answer**

I would design authentication with a login form, API service, secure session handling, global auth state, protected routes, logout flow, and role-based redirects. For security, I would prefer HttpOnly cookies and always validate permissions on the backend too.

---

# **5\. Design a Role-Based Access UI**

## **Problem meaning**

Role-based access UI means showing or hiding UI features based on the user’s role or permissions.

## **Real-life scenario**

An admin can see “Delete User”, but a normal user cannot.

## **Architecture approach**

Role-Based UI  
│  
├── User Role  
├── Permission Map  
├── Permission Guard Component  
├── Route Protection  
├── Conditional UI Rendering  
└── Backend Permission Validation

## **Example roles**

type Role \= "admin" \| "manager" \| "user";

type Permission \=  
 \| "user:view"  
 \| "user:create"  
 \| "user:delete"  
 \| "report:view";

## **Permission map**

const rolePermissions: Record\<Role, Permission\[\]\> \= {  
 admin: \["user:view", "user:create", "user:delete", "report:view"\],  
 manager: \["user:view", "report:view"\],  
 user: \["report:view"\],  
};

## **Permission check**

function hasPermission(role: Role, permission: Permission): boolean {  
 return rolePermissions\[role\].includes(permission);  
}

## **UI guard**

type PermissionGuardProps \= {  
 role: Role;  
 permission: Permission;  
 children: React.ReactNode;  
};

function PermissionGuard({  
 role,  
 permission,  
 children,  
}: PermissionGuardProps): JSX.Element \| null {  
 if (\!hasPermission(role, permission)) {  
   return null;  
 }

 return \<\>{children}\</\>;  
}

## **Usage**

\<PermissionGuard role="admin" permission="user:delete"\>  
 \<button\>Delete User\</button\>  
\</PermissionGuard\>

## **Interview answer**

I would build a permission-based system instead of hardcoding roles everywhere. The UI would use permission guards for buttons, pages, and routes. Backend validation is still required because frontend hiding is not real security.

---

# **6\. Design a Micro Frontend Architecture**

## **Problem meaning**

Micro frontend architecture splits a large frontend application into smaller independently developed and deployed frontend apps.

## **Real-life scenario**

A large enterprise app may have separate teams for dashboard, billing, reports, user management, and settings. Each team can own one frontend module.

## **Architecture approach**

Shell App  
│  
├── Auth  
├── Navigation  
├── Shared Layout  
├── Shared Design System  
│  
├── Remote App: Dashboard  
├── Remote App: Billing  
├── Remote App: Reports  
└── Remote App: Settings

## **Common approaches**

Module Federation  
Single-SPA  
Iframe-based integration  
Build-time package integration  
Route-based integration

## **Key concerns**

Shared authentication  
Shared design system  
Routing coordination  
Versioning shared packages  
Independent deployment  
Error isolation  
Performance  
Consistent user experience

## **Example concept**

/shell  
 loads /dashboard remote  
 loads /billing remote  
 loads /reports remote

## **Interview answer**

I would use a shell application to handle authentication, layout, navigation, and shared dependencies. Each micro frontend would own a business domain and be independently deployed. Shared UI components would come from a versioned design system package.

---

# **7\. How Would You Structure a Large Enterprise React App?**

## **Problem meaning**

This question checks whether you can organize a frontend app so it stays scalable and maintainable.

## **Recommended structure**

src/  
├── app/  
│   ├── providers/  
│   ├── routes/  
│   └── store/  
│  
├── features/  
│   ├── auth/  
│   ├── dashboard/  
│   ├── users/  
│   └── reports/  
│  
├── shared/  
│   ├── components/  
│   ├── hooks/  
│   ├── utils/  
│   ├── constants/  
│   └── types/  
│  
├── services/  
│   ├── apiClient.ts  
│   └── interceptors.ts  
│  
└── styles/  
   ├── globals.css  
   └── tokens.css

## **Feature folder example**

features/users/  
├── components/  
├── hooks/  
├── services/  
├── types/  
├── utils/  
└── UsersPage.tsx

## **Important principles**

Feature-based structure  
Shared components separated  
Business logic separated from UI  
API logic separated  
Types colocated with features  
Reusable hooks  
Consistent naming  
Testing strategy

## **Interview answer**

I would structure a large React app by features, not by file type only. Each feature would contain its components, hooks, services, and types. Shared reusable code would live in a shared folder. This improves scalability, ownership, and maintainability.

---

# **8\. How Would You Handle Common UI Components Across Teams?**

## **Problem meaning**

This checks how you maintain UI consistency when multiple teams work on different parts of an app.

## **Real-life scenario**

If five teams create five different buttons, the product looks inconsistent.

## **Architecture approach**

Shared Design System  
│  
├── Design Tokens  
├── Component Library  
├── Storybook Documentation  
├── Accessibility Guidelines  
├── Versioned Package  
└── Contribution Process

## **Practical package example**

@company/ui  
@company/icons  
@company/theme  
@company/hooks

## **Usage**

import { Button, Modal, Input } from "@company/ui";

function UserForm(): JSX.Element {  
 return (  
   \<form\>  
     \<Input label="Name" /\>  
     \<Button variant="primary"\>Save\</Button\>  
   \</form\>  
 );  
}

## **Governance**

Create contribution guidelines  
Code review by design system team  
Use semantic versioning  
Publish changelog  
Maintain migration guide  
Write visual regression tests

## **Interview answer**

I would create a shared UI package with Storybook documentation, design tokens, accessibility standards, versioning, and contribution guidelines. Teams should consume common components from the package instead of recreating them.

---

# **9\. How Would You Handle Versioning in Frontend Packages?**

## **Problem meaning**

Versioning ensures teams can safely upgrade shared frontend packages without breaking applications.

## **Real-life scenario**

If a shared Button component changes its prop name, many apps may break unless versioning is handled properly.

## **Use semantic versioning**

MAJOR.MINOR.PATCH

Example:

1.0.0  
1.1.0  
1.1.1  
2.0.0

## **Meaning**

PATCH: bug fix, no breaking change  
MINOR: new feature, backward compatible  
MAJOR: breaking change

## **Practical package release**

{  
 "name": "@company/ui",  
 "version": "1.4.2"  
}

## **Best practices**

Use changelogs  
Use release notes  
Use migration guides  
Avoid breaking changes frequently  
Deprecate before removing  
Use automated release tools  
Write tests before publishing  
Pin or control dependency versions

## **Interview answer**

I would use semantic versioning for frontend packages. Patch versions are for fixes, minor versions for backward-compatible features, and major versions for breaking changes. I would also maintain changelogs, migration guides, and automated CI checks before publishing.

---

# **10\. How Would You Handle Accessibility in a Large App?**

## **Problem meaning**

Accessibility at scale means ensuring the whole application is usable by keyboard users, screen readers, and users with disabilities.

## **Real-life scenario**

In an enterprise app, hundreds of pages and components must be accessible consistently.

## **Strategy**

Use semantic HTML  
Build accessible shared components  
Keyboard navigation  
ARIA only when needed  
Color contrast checks  
Focus management  
Screen reader testing  
Automated accessibility tests  
Accessibility review in PR process

## **Example accessible button**

\<button type="button" aria-label="Close modal"\>  
 ×  
\</button\>

## **Example modal concerns**

Trap focus inside modal  
Close on Escape  
Return focus to trigger button  
Use role="dialog"  
Use aria-labelledby  
Prevent background scroll

## **Modal example**

\<div  
 role="dialog"  
 aria-modal="true"  
 aria-labelledby="modal-title"  
\>  
 \<h2 id="modal-title"\>Delete User\</h2\>  
 \<p\>Are you sure?\</p\>  
 \<button\>Cancel\</button\>  
 \<button\>Delete\</button\>  
\</div\>

## **Interview answer**

I would handle accessibility by building accessible shared components, enforcing semantic HTML, keyboard navigation, focus management, ARIA where needed, color contrast checks, automated tests, and accessibility reviews during development.

---

# **11\. How Would You Handle Internationalization?**

## **Problem meaning**

Internationalization, or i18n, means designing the app so it can support multiple languages and regions.

## **Real-life scenario**

A dashboard may need to support English, Hindi, Spanish, and Japanese.

## **Architecture approach**

i18n System  
│  
├── Translation Files  
├── Locale Detection  
├── Language Switcher  
├── Date/Time Formatting  
├── Number/Currency Formatting  
├── RTL Support  
└── Fallback Language

## **Translation file**

const en \= {  
 dashboard: {  
   title: "Dashboard",  
   welcome: "Welcome, {{name}}",  
 },  
};

const hi \= {  
 dashboard: {  
   title: "डैशबोर्ड",  
   welcome: "स्वागत है, {{name}}",  
 },  
};

## **Component usage**

function DashboardTitle(): JSX.Element {  
 return \<h1\>{t("dashboard.title")}\</h1\>;  
}

## **Important concerns**

Do not hardcode text  
Support pluralization  
Support date formatting  
Support currency formatting  
Handle right-to-left languages  
Lazy load language files  
Fallback missing translations

## **Example date formatting**

const formattedDate \= new Intl.DateTimeFormat("en-IN", {  
 dateStyle: "medium",  
}).format(new Date());

## **Interview answer**

I would handle i18n by storing text in translation files, avoiding hardcoded strings, using locale-based formatting for dates and currency, supporting fallback language, lazy-loading translation files, and designing layouts that can handle longer text and RTL languages.

---

# **12\. How Would You Handle Theming/Dark Mode?**

## **Problem meaning**

Theming allows the UI appearance to change based on brand, user preference, or dark/light mode.

## **Real-life scenario**

A user can switch between light mode and dark mode in settings.

## **Architecture approach**

Theme System  
│  
├── Design Tokens  
├── CSS Variables  
├── Theme Provider  
├── User Preference  
├── System Preference  
└── Persistent Storage

## **CSS variables**

:root {  
 \--color-bg: \#ffffff;  
 \--color-text: \#111111;  
 \--color-primary: \#2563eb;  
}

\[data-theme="dark"\] {  
 \--color-bg: \#111111;  
 \--color-text: \#ffffff;  
 \--color-primary: \#60a5fa;  
}

## **Usage**

body {  
 background-color: var(--color-bg);  
 color: var(--color-text);  
}

.button {  
 background-color: var(--color-primary);  
}

## **React theme toggle**

function setTheme(theme: "light" \| "dark"): void {  
 document.documentElement.setAttribute("data-theme", theme);  
 localStorage.setItem("theme", theme);  
}

## **Important concerns**

Avoid flash of wrong theme  
Use system preference  
Persist user choice  
Use design tokens  
Test contrast in both themes  
Support brand themes if needed

## **Interview answer**

I would build theming using design tokens and CSS variables. A theme provider or root attribute would switch between light and dark mode. I would persist user preference, respect system preference, and ensure accessibility contrast in all themes.

---

# **13\. How Would You Handle Error Logging?**

## **Problem meaning**

Error logging captures frontend errors in production so developers can debug real user issues.

## **Real-life scenario**

A page crashes for users in Safari, but it works on the developer’s machine. Error logging helps identify the issue.

## **What to log**

JavaScript runtime errors  
Unhandled promise rejections  
API errors  
React component crashes  
User environment  
Route information  
Performance issues

## **Architecture approach**

Error Logging  
│  
├── Global Error Handler  
├── Promise Rejection Handler  
├── React Error Boundary  
├── API Error Interceptor  
├── Logging Service  
└── Monitoring Dashboard

## **Global error handling**

window.addEventListener("error", (event) \=\> {  
 console.error("Global error:", {  
   message: event.message,  
   file: event.filename,  
   line: event.lineno,  
 });  
});

window.addEventListener("unhandledrejection", (event) \=\> {  
 console.error("Unhandled promise rejection:", event.reason);  
});

## **Error boundary**

class ErrorBoundary extends React.Component\<  
 { children: React.ReactNode },  
 { hasError: boolean }  
\> {  
 constructor(props: { children: React.ReactNode }) {  
   super(props);  
   this.state \= { hasError: false };  
 }

 static getDerivedStateFromError(): { hasError: boolean } {  
   return { hasError: true };  
 }

 componentDidCatch(error: Error): void {  
   console.error("React error:", error);  
 }

 render(): React.ReactNode {  
   if (this.state.hasError) {  
     return \<p\>Something went wrong.\</p\>;  
   }

   return this.props.children;  
 }  
}

## **Interview answer**

I would handle error logging using global error listeners, unhandled promise rejection tracking, React Error Boundaries, API interceptors, and production monitoring tools like Sentry, Datadog, New Relic, or Bugsnag. I would also use source maps to debug minified production errors.

---

# **14\. How Would You Handle Feature Flags?**

## **Problem meaning**

Feature flags allow teams to enable or disable features without deploying new code.

## **Real-life scenario**

A company wants to release a new dashboard only to internal users first, then 10% of users, then everyone.

## **Architecture approach**

Feature Flag System  
│  
├── Flag Config  
├── User Targeting  
├── Environment Targeting  
├── Remote Config  
├── FeatureGate Component  
└── Analytics

## **Example flags**

type FeatureFlags \= {  
 newDashboard: boolean;  
 betaSearch: boolean;  
 darkMode: boolean;  
};

const flags: FeatureFlags \= {  
 newDashboard: true,  
 betaSearch: false,  
 darkMode: true,  
};

## **Feature gate component**

type FeatureGateProps \= {  
 enabled: boolean;  
 children: React.ReactNode;  
 fallback?: React.ReactNode;  
};

function FeatureGate({  
 enabled,  
 children,  
 fallback \= null,  
}: FeatureGateProps): JSX.Element {  
 return \<\>{enabled ? children : fallback}\</\>;  
}

## **Usage**

\<FeatureGate enabled={flags.newDashboard} fallback={\<OldDashboard /\>}\>  
 \<NewDashboard /\>  
\</FeatureGate\>

## **Best practices**

Keep flag names clear  
Remove old flags after rollout  
Do not leave dead flags forever  
Support environment-based flags  
Support user/role-based flags  
Log flag usage  
Have safe fallback UI

## **Interview answer**

I would implement feature flags using a central config or remote flag service. Features would be wrapped with a FeatureGate component. I would support environment, role, and percentage-based rollout, and remove old flags after release to avoid technical debt.

---

# **15\. How Would You Handle Browser Compatibility?**

## **Problem meaning**

Browser compatibility means ensuring the frontend works properly across different browsers, devices, and screen sizes.

## **Real-life scenario**

A feature works in Chrome but breaks in Safari because Safari handles a CSS or JavaScript feature differently.

## **Strategy**

Define supported browsers  
Use transpilation  
Use polyfills when needed  
Use Autoprefixer  
Avoid experimental APIs  
Use feature detection  
Test on real browsers  
Use fallbacks  
Monitor production errors by browser

## **Build tools**

Babel  
TypeScript  
PostCSS  
Autoprefixer  
Browserslist  
Polyfills

## **Example Browserslist**

{  
 "browserslist": \[  
   "last 2 Chrome versions",  
   "last 2 Firefox versions",  
   "last 2 Safari versions",  
   "last 2 Edge versions"  
 \]  
}

## **CSS fallback example**

.layout {  
 display: block;  
}

@supports (display: grid) {  
 .layout {  
   display: grid;  
   grid-template-columns: 1fr 1fr;  
 }  
}

## **JavaScript feature detection**

if ("IntersectionObserver" in window) {  
 // Use IntersectionObserver  
} else {  
 // Use fallback  
}

## **Interview answer**

I would first define the supported browser matrix. Then I would use Babel, TypeScript, Browserslist, Autoprefixer, feature detection, fallbacks, and cross-browser testing. I would also monitor production errors by browser to catch real-world compatibility issues.

---

# **Quick System Design Revision**

Reusable component library:  
Design tokens \+ typed components \+ Storybook \+ accessibility \+ versioning.

Dashboard:  
Modular cards, charts, tables, filters, loading/error states, responsive layout.

Notification system:  
Toast \+ notification center \+ global store \+ aria-live \+ real-time support.

Authentication:  
Login form \+ API \+ session handling \+ protected routes \+ logout \+ secure cookies.

Role-based UI:  
Permission map \+ PermissionGuard \+ protected routes \+ backend validation.

Micro frontend:  
Shell app \+ remote apps \+ shared design system \+ independent deployment.

Enterprise React structure:  
Feature-based folders \+ shared components \+ services \+ hooks \+ tests.

Common UI across teams:  
Shared package \+ Storybook \+ design tokens \+ contribution rules.

Versioning:  
Semantic versioning \+ changelog \+ migration guide.

Accessibility:  
Semantic HTML \+ keyboard support \+ focus management \+ automated tests.

Internationalization:  
Translation files \+ locale formatting \+ fallback \+ RTL support.

Theming:  
CSS variables \+ design tokens \+ persisted user preference.

Error logging:  
Error boundaries \+ global handlers \+ API interceptors \+ monitoring tools.

Feature flags:  
Central flag config \+ FeatureGate \+ gradual rollout \+ cleanup old flags.

Browser compatibility:  
Browserslist \+ polyfills \+ Autoprefixer \+ feature detection \+ testing.

# **1\. What is Unit Testing?**

## **Definition**

Unit testing means testing the smallest independent part of code, usually a function, hook, reducer, or small component.

## **Real-life scenario**

If you have a function that calculates cart total, you test only that function with different inputs.

## **Example**

function add(a: number, b: number): number {  
 return a \+ b;  
}

test("adds two numbers", () \=\> {  
 expect(add(2, 3)).toBe(5);  
});

## **Interview answer**

Unit testing checks a small isolated piece of code. It helps catch bugs early and gives confidence that individual functions, components, or reducers work correctly.

---

# **2\. What is Integration Testing?**

## **Definition**

Integration testing checks whether multiple parts of the application work correctly together.

## **Real-life scenario**

A login form has input fields, validation, API call, loading state, error handling, and redirect. Testing the full login behavior is integration testing.

## **Example**

test("submits login form successfully", async () \=\> {  
 render(\<LoginForm /\>);

 await userEvent.type(screen.getByLabelText(/email/i), "test@example.com");  
 await userEvent.type(screen.getByLabelText(/password/i), "password123");

 await userEvent.click(screen.getByRole("button", { name: /login/i }));

 expect(await screen.findByText(/welcome/i)).toBeInTheDocument();  
});

## **Interview answer**

Integration testing verifies that multiple units work together. In frontend, this usually means testing components with forms, API mocks, state updates, and user interactions together.

---

# **3\. What is End-to-End Testing?**

## **Definition**

End-to-end testing tests the complete user journey in a real or browser-like environment.

## **Real-life scenario**

Testing this full flow:

Open website → Login → Go to dashboard → Add product → Logout

## **Example with Playwright**

import { test, expect } from "@playwright/test";

test("user can login and see dashboard", async ({ page }) \=\> {  
 await page.goto("http\://localhost:3000/login");

 await page.fill("input\[name='email'\]", "test@example.com");  
 await page.fill("input\[name='password'\]", "password123");

 await page.click("button\[type='submit'\]");

 await expect(page.getByText("Dashboard")).toBeVisible();  
});

## **Interview answer**

End-to-end testing checks the application from the user’s point of view. It validates complete flows like login, checkout, search, and form submission across frontend and backend.

---

# **4\. Jest vs React Testing Library**

## **Jest**

Jest is a JavaScript testing framework.

It provides:

test runner  
assertions  
mocking  
coverage  
snapshot testing

Example:

test("checks value", () \=\> {  
 expect(10).toBe(10);  
});

## **React Testing Library**

React Testing Library is used to test React components from the user’s perspective.

It provides:

render  
screen  
fireEvent  
userEvent  
queries like getByRole, getByText

Example:

render(\<button\>Submit\</button\>);

expect(screen.getByRole("button", { name: /submit/i })).toBeInTheDocument();

## **Real-life scenario**

Jest is the exam hall. React Testing Library is the method used to inspect React components like a real user.

## **Interview answer**

Jest is the test runner and assertion library. React Testing Library is used to render and interact with React components in tests. Usually, both are used together.

---

# **5\. Cypress vs Playwright**

## **Cypress**

Cypress is an end-to-end testing tool mainly focused on browser testing. It has a strong developer experience and interactive test runner.

## **Playwright**

Playwright is an end-to-end testing tool that supports multiple browsers like Chromium, Firefox, and WebKit. It is strong for cross-browser testing.

## **Comparison**

| Feature | Cypress | Playwright |
| ----- | ----- | ----- |
| Main use | E2E testing | E2E testing |
| Browser support | Good | Very strong |
| Multi-tab support | Limited | Strong |
| Cross-browser | Good | Better |
| Auto-waiting | Yes | Yes |
| API testing | Possible | Strong |
| Parallel testing | Yes | Yes |

## **Real-life scenario**

If the company mainly wants simple frontend E2E tests, Cypress is fine. If they need strong cross-browser testing, including Safari-like WebKit testing, Playwright is often preferred.

## **Interview answer**

Both Cypress and Playwright are used for E2E testing. Cypress has excellent developer experience, while Playwright is very strong for cross-browser, multi-tab, and modern automation scenarios.

---

# **6\. How do you test a React component?**

## **Definition**

A React component should be tested based on what the user sees and does, not internal implementation details.

## **Real-life scenario**

For a button component, test whether it renders correctly and calls `onClick` when clicked.

## **Example**

type ButtonProps \= {  
 label: string;  
 onClick: () \=\> void;  
};

function Button({ label, onClick }: ButtonProps): JSX.Element {  
 return \<button onClick={onClick}\>{label}\</button\>;  
}

Test:

import { render, screen } from "@testing-library/react";  
import userEvent from "@testing-library/user-event";

test("calls onClick when button is clicked", async () \=\> {  
 const handleClick \= jest.fn();

 render(\<Button label="Save" onClick={handleClick} /\>);

 await userEvent.click(screen.getByRole("button", { name: /save/i }));

 expect(handleClick).toHaveBeenCalledTimes(1);  
});

## **Interview answer**

I test React components by rendering them, querying elements like a user, performing interactions, and asserting visible output or callback behavior.

---

# **7\. How do you mock API calls?**

## **Definition**

Mocking API calls means replacing real API requests with fake responses during testing.

## **Real-life scenario**

While testing a user table, we should not depend on real backend data. We mock the API response.

## **Example using `jest.fn`**

global.fetch \= jest.fn(() \=\>  
 Promise.resolve({  
   ok: true,  
   json: () \=\>  
     Promise.resolve(\[  
       { id: 1, name: "Surya" },  
       { id: 2, name: "Rahul" },  
     \]),  
 } as Response)  
);

Component test:

test("renders users from API", async () \=\> {  
 render(\<UserTable /\>);

 expect(await screen.findByText("Surya")).toBeInTheDocument();  
 expect(await screen.findByText("Rahul")).toBeInTheDocument();  
});

## **Better approach**

Use **MSW**, Mock Service Worker, for realistic API mocking.

import { rest } from "msw";

export const handlers \= \[  
 rest.get("/api/users", (req, res, ctx) \=\> {  
   return res(  
     ctx.json(\[  
       { id: 1, name: "Surya" },  
       { id: 2, name: "Rahul" },  
     \])  
   );  
 }),  
\];

## **Interview answer**

I mock API calls so tests are stable and independent of backend availability. For simple cases, I mock `fetch` or Axios. For realistic tests, I prefer MSW because it mocks requests at the network level.

---

# **8\. How do you test hooks?**

## **Definition**

Hooks are tested by rendering them inside a test environment and checking their state or returned functions.

## **Real-life scenario**

A custom `useCounter` hook should increase, decrease, and reset count correctly.

## **Hook example**

import { useState } from "react";

function useCounter(initialValue: number \= 0\) {  
 const \[count, setCount\] \= useState\<number\>(initialValue);

 function increment(): void {  
   setCount((prev) \=\> prev \+ 1);  
 }

 function decrement(): void {  
   setCount((prev) \=\> prev \- 1);  
 }

 return {  
   count,  
   increment,  
   decrement,  
 };  
}

## **Test example**

import { renderHook, act } from "@testing-library/react";

test("increments counter", () \=\> {  
 const { result } \= renderHook(() \=\> useCounter(0));

 act(() \=\> {  
   result.current.increment();  
 });

 expect(result.current.count).toBe(1);  
});

## **Interview answer**

I test custom hooks using `renderHook`. When the hook updates state, I wrap actions inside `act`. If the hook depends on context, I provide a wrapper provider.

---

# **9\. How do you test forms?**

## **Definition**

Form testing checks user input, validation, submission, error messages, and success behavior.

## **Real-life scenario**

For a signup form, test required fields, invalid email, password length, and successful submit.

## **Example**

function LoginForm(): JSX.Element {  
 const \[email, setEmail\] \= React.useState\<string\>("");  
 const \[error, setError\] \= React.useState\<string\>("");

 function handleSubmit(event: React.FormEvent): void {  
   event.preventDefault();

   if (\!email.includes("@")) {  
     setError("Invalid email");  
     return;  
   }  
 }

 return (  
   \<form onSubmit={handleSubmit}\>  
     \<label htmlFor="email"\>Email\</label\>

     \<input  
       id="email"  
       value={email}  
       onChange={(event) \=\> setEmail(event.target.value)}  
     /\>

     {error && \<p role="alert"\>{error}\</p\>}

     \<button type="submit"\>Login\</button\>  
   \</form\>  
 );  
}

Test:

test("shows error for invalid email", async () \=\> {  
 render(\<LoginForm /\>);

 await userEvent.type(screen.getByLabelText(/email/i), "wrongemail");  
 await userEvent.click(screen.getByRole("button", { name: /login/i }));

 expect(screen.getByRole("alert")).toHaveTextContent("Invalid email");  
});

## **Interview answer**

I test forms by simulating real user typing and submitting. I check validation messages, disabled states, API calls, loading state, and success or failure output.

---

# **10\. How do you test async code?**

## **Definition**

Async testing means testing code that completes later, such as API calls, timers, promises, and delayed UI updates.

## **Real-life scenario**

A user list shows “Loading…” first, then displays users after API response.

## **Example**

test("loads user after API call", async () \=\> {  
 render(\<UserProfile /\>);

 expect(screen.getByText(/loading/i)).toBeInTheDocument();

 expect(await screen.findByText("Surya")).toBeInTheDocument();  
});

## **Useful async methods**

findByText  
findByRole  
waitFor  
waitForElementToBeRemoved

## **Example with `waitFor`**

await waitFor(() \=\> {  
 expect(screen.getByText("Success")).toBeInTheDocument();  
});

## **Interview answer**

I test async code using `async/await`, `findBy` queries, and `waitFor`. I avoid fixed delays because they make tests slow and flaky.

---

# **11\. What is Code Coverage?**

## **Definition**

Code coverage shows how much of the code is executed by tests.

## **Types of coverage**

Statement coverage  
Branch coverage  
Function coverage  
Line coverage

## **Real-life scenario**

If your form has success and error cases, but tests only cover success, branch coverage will show that error logic is not tested.

## **Example command**

npm test \-- \--coverage

## **Example output**

Statements: 85%  
Branches: 70%  
Functions: 80%  
Lines: 85%

## **Interview answer**

Code coverage measures how much code is covered by tests. It is useful, but high coverage does not always mean good tests. The quality of assertions matters more than just percentage.

---

# **12\. What should not be unit tested?**

## **Definition**

Not everything needs unit testing. Unit tests should focus on meaningful logic, not framework internals or simple static markup.

## **Should usually not unit test**

Third-party library behavior  
Simple static UI with no logic  
Implementation details  
CSS styles in detail  
Private internal functions directly  
Framework behavior  
Generated code

## **Bad test example**

expect(component.state.isOpen).toBe(true);

This tests implementation detail.

## **Better test**

expect(screen.getByText("Modal content")).toBeInTheDocument();

This tests user-visible behavior.

## **Real-life scenario**

Do not test whether React’s `useState` works. Test what the user sees after clicking a button.

## **Interview answer**

I avoid unit testing third-party libraries, framework behavior, implementation details, and simple static markup. I focus on business logic, user behavior, edge cases, and important UI states.

---

# **13\. Snapshot Testing Advantages/Disadvantages**

## **Definition**

Snapshot testing saves a rendered output and compares future output against it.

## **Example**

import renderer from "react-test-renderer";

test("button snapshot", () \=\> {  
 const tree \= renderer.create(\<button\>Save\</button\>).toJSON();

 expect(tree).toMatchSnapshot();  
});

## **Advantages**

Quick to write  
Good for detecting unexpected UI structure changes  
Useful for stable presentational components

## **Disadvantages**

Snapshots become large  
Developers may update snapshots without checking  
Not good for testing behavior  
Can break often for harmless changes  
Low confidence if overused

## **Real-life scenario**

Snapshot testing is okay for a small icon component. It is not ideal for testing a complex form flow.

## **Interview answer**

Snapshot testing is useful for catching unexpected UI output changes, but it should not replace behavior testing. Large snapshots are hard to review and can create false confidence.

---

# **14\. How do you test Redux logic?**

## **Definition**

Redux testing usually involves testing reducers, actions, selectors, and sometimes connected components.

## **Real-life scenario**

A cart reducer should correctly add items, remove items, and calculate quantity.

## **Reducer example**

type CartItem \= {  
 id: number;  
 name: string;  
 quantity: number;  
};

type CartState \= {  
 items: CartItem\[\];  
};

type CartAction \=  
 \| { type: "cart/add"; payload: CartItem }  
 \| { type: "cart/remove"; payload: number };

const initialState: CartState \= {  
 items: \[\],  
};

function cartReducer(  
 state: CartState \= initialState,  
 action: CartAction  
): CartState {  
 switch (action.type) {  
   case "cart/add":  
     return {  
       ...state,  
       items: \[...state.items, action.payload\],  
     };

   case "cart/remove":  
     return {  
       ...state,  
       items: state.items.filter((item) \=\> item.id \!== action.payload),  
     };

   default:  
     return state;  
 }  
}

Test:

test("adds item to cart", () \=\> {  
 const action: CartAction \= {  
   type: "cart/add",  
   payload: {  
     id: 1,  
     name: "Laptop",  
     quantity: 1,  
   },  
 };

 const state \= cartReducer(initialState, action);

 expect(state.items).toHaveLength(1);  
 expect(state.items\[0\].name).toBe("Laptop");  
});

## **Testing component with Redux provider**

import { Provider } from "react-redux";

render(  
 \<Provider store={store}\>  
   \<CartPage /\>  
 \</Provider\>  
);

## **Interview answer**

I test Redux by testing reducers as pure functions, selectors with sample state, async thunks with mocked APIs, and connected components by rendering them with a test store.

---

# **15\. How do you test user interactions?**

## **Definition**

Testing user interactions means simulating real user behavior like clicking, typing, selecting, hovering, submitting forms, and keyboard navigation.

## **Real-life scenario**

A user opens a modal, types a value, submits the form, and sees a success message.

## **Example**

function Counter(): JSX.Element {  
 const \[count, setCount\] \= React.useState\<number\>(0);

 return (  
   \<div\>  
     \<p\>Count: {count}\</p\>

     \<button onClick={() \=\> setCount((prev) \=\> prev \+ 1)}\>  
       Increment  
     \</button\>  
   \</div\>  
 );  
}

Test:

import { render, screen } from "@testing-library/react";  
import userEvent from "@testing-library/user-event";

test("increments count on button click", async () \=\> {  
 render(\<Counter /\>);

 expect(screen.getByText("Count: 0")).toBeInTheDocument();

 await userEvent.click(screen.getByRole("button", { name: /increment/i }));

 expect(screen.getByText("Count: 1")).toBeInTheDocument();  
});

## **Form interaction example**

await userEvent.type(screen.getByLabelText(/email/i), "test@example.com");  
await userEvent.click(screen.getByRole("button", { name: /submit/i }));

## **Interview answer**

I test user interactions using React Testing Library and `userEvent` because it behaves closer to real users than directly calling functions. I test visible output after the interaction, not internal state.

---

# **Quick Testing Revision**

Unit testing:  
Tests small isolated logic like functions, reducers, hooks, or simple components.

Integration testing:  
Tests multiple parts working together.

End-to-end testing:  
Tests full user journeys in a real browser.

Jest:  
Test runner, assertions, mocks, coverage.

React Testing Library:  
Tests React UI from the user’s perspective.

Cypress and Playwright:  
Used for E2E testing. Playwright is stronger for cross-browser testing.

Mock API:  
Use mocked fetch, Axios mock, or MSW.

Test hooks:  
Use renderHook and act.

Test forms:  
Type input, submit form, check validation and success/error states.

Async tests:  
Use findBy, waitFor, and async/await.

Coverage:  
Shows how much code runs during tests, but quality matters more than percentage.

Do not unit test:  
Third-party libraries, framework internals, implementation details, and simple static markup.

Snapshot:  
Useful for stable UI structure, but bad when overused.

Redux:  
Test reducers, selectors, thunks, and connected components with a test store.

User interactions:  
Use userEvent and assert what appears on screen.

# **1\. What is Hoisting?**

## **Meaning**

Hoisting means JavaScript prepares variable and function declarations before executing code.

console.log(a); // undefined  
var a \= 10;

With `var`, declaration is hoisted but value is not.

// console.log(b); // Error  
let b \= 20;

`let` and `const` are also hoisted, but they stay in the **Temporal Dead Zone**.

## **Interview answer**

Hoisting is JavaScript’s behavior of moving declarations to the top of their scope during the memory creation phase. `var` is hoisted with `undefined`, while `let` and `const` are hoisted but cannot be accessed before declaration.

---

# **2\. What are Closures?**

## **Meaning**

A closure is when an inner function remembers variables from its outer function even after the outer function has finished.

function createCounter(): () \=\> number {  
 let count \= 0;

 return function (): number {  
   count++;  
   return count;  
 };  
}

const counter \= createCounter();

console.log(counter()); // 1  
console.log(counter()); // 2

## **Real-life scenario**

A shopping cart remembers item count even after the cart function was created.

## **Interview answer**

A closure allows a function to access variables from its lexical scope even after the outer function has completed. Closures are useful for private state, memoization, callbacks, and function factories.

---

# **3\. Explain React Fiber**

## **Meaning**

React Fiber is React’s internal rendering engine. It helps React break rendering work into small units so the UI can stay responsive.

## **Real-life scenario**

If a large list is rendering, React Fiber can pause work, handle a user click, then continue rendering.

## **Interview answer**

React Fiber is the internal architecture React uses for rendering and reconciliation. It allows React to split work into small chunks, prioritize updates, pause and resume rendering, and improve responsiveness for complex UIs.

---

# **4\. What is Code Splitting?**

## **Meaning**

Code splitting means breaking a large JavaScript bundle into smaller chunks that load only when needed.

## **Example**

import React, { lazy, Suspense } from "react";

const AdminPage \= lazy(() \=\> import("./AdminPage"));

export default function App(): JSX.Element {  
 return (  
   \<Suspense fallback={\<p\>Loading...\</p\>}\>  
     \<AdminPage /\>  
   \</Suspense\>  
 );  
}

## **Interview answer**

Code splitting reduces initial bundle size by loading only the code required for the current page or feature. It improves page load speed and is commonly done using dynamic imports and lazy loading.

---

# **5\. Explain Lazy Loading**

## **Meaning**

Lazy loading means delaying the loading of non-critical resources until they are needed.

## **Real-life scenario**

A modal, chart, image, or video player does not need to load during initial page load.

\<img src="product.webp" loading="lazy" alt="Product" /\>

## **Interview answer**

Lazy loading improves performance by loading resources only when required. In React, we lazy load components with `React.lazy`; in HTML, we can lazy load images and iframes using `loading="lazy"`.

---

# **6\. What is Tree Shaking?**

## **Meaning**

Tree shaking removes unused code from the final JavaScript bundle.

// utils.ts  
export function add(a: number, b: number): number {  
 return a \+ b;  
}

export function multiply(a: number, b: number): number {  
 return a \* b;  
}  
import { add } from "./utils";

Only `add` is used, so `multiply` can be removed in production.

## **Interview answer**

Tree shaking is a build optimization technique that removes unused exports from the final bundle. It works best with ES modules using `import` and `export`.

---

# **7\. Explain CORS in Simple Terms**

## **Meaning**

CORS means **Cross-Origin Resource Sharing**. It is a browser security rule that controls whether one website can call an API from another domain.

## **Real-life scenario**

Frontend:

https\://app.com

Backend:

https\://api.com

The browser blocks the request unless the backend allows it.

## **Interview answer**

CORS is a browser security mechanism. If a frontend app calls an API from a different origin, the backend must allow it using CORS headers like `Access-Control-Allow-Origin`.

---

# **8\. What Causes UI Jank?**

## **Meaning**

UI jank means the interface feels laggy, stuck, or not smooth.

## **Common causes**

Heavy JavaScript on main thread  
Large DOM updates  
Expensive animations  
Too many re-renders  
Large images  
Layout thrashing  
Blocking API processing

## **Interview answer**

UI jank happens when the browser’s main thread is too busy to render frames smoothly. I reduce it by splitting heavy work, using virtualization, avoiding expensive re-renders, optimizing animations, and moving heavy computation to Web Workers.

---

# **9\. What are Stale Closures in React?**

## **Meaning**

A stale closure happens when a function remembers an old value of state or props.

## **Example**

function Counter(): JSX.Element {  
 const \[count, setCount\] \= React.useState\<number\>(0);

 React.useEffect(() \=\> {  
   const timer \= setInterval(() \=\> {  
     console.log(count); // stale value  
   }, 1000);

   return () \=\> clearInterval(timer);  
 }, \[\]);

 return \<button onClick={() \=\> setCount(count \+ 1)}\>Add\</button\>;  
}

## **Fix**

setCount((prev) \=\> prev \+ 1);

Or include dependency:

React.useEffect(() \=\> {  
 console.log(count);  
}, \[count\]);

## **Interview answer**

A stale closure happens when a callback captures an old state value. In React, I fix it using dependency arrays, functional state updates, or refs depending on the case.

---

# **10\. Explain Optimistic UI Updates**

## **Meaning**

Optimistic UI means updating the UI before the server confirms success.

## **Real-life scenario**

When a user likes a post, the like count increases immediately. If the API fails, we roll back.

async function likePost(): Promise\<void\> {  
 setLiked(true);

 try {  
   await api.likePost();  
 } catch {  
   setLiked(false);  
 }  
}

## **Interview answer**

Optimistic UI improves perceived speed by updating the interface immediately. If the server request fails, we rollback the UI and show an error.

---

# **11\. Difference Between CSR and SSR**

## **CSR — Client-Side Rendering**

The browser downloads JavaScript and renders UI on the client.

## **SSR — Server-Side Rendering**

The server generates HTML and sends it to the browser.

## **Real-life scenario**

CSR → admin panel, dashboards, highly interactive apps  
SSR → SEO pages, product pages, news pages

## **Interview answer**

CSR renders content in the browser after JavaScript loads. SSR renders HTML on the server for each request, improving SEO and first content visibility.

---

# **12\. Explain Prototypal Inheritance**

## **Meaning**

Objects can inherit properties and methods from other objects through the prototype chain.

const animal \= {  
 eat(): void {  
   console.log("Eating");  
 },  
};

const dog \= Object.create(animal);

dog.eat(); // Eating

## **Interview answer**

Prototypal inheritance means one object can access methods and properties from another object through its prototype. JavaScript uses prototypes instead of classical inheritance internally.

---

# **13\. Difference Between Shallow Copy and Deep Copy**

## **Shallow copy**

Copies only the first level.

const user \= {  
 name: "A",  
 address: {  
   city: "Kolkata",  
 },  
};

const copy \= { ...user };

copy.address.city \= "Delhi";

console.log(user.address.city); // Delhi

## **Deep copy**

Copies nested data also.

const deepCopy \= structuredClone(user);

## **Interview answer**

A shallow copy copies only top-level values, so nested objects still share references. A deep copy creates independent copies of nested objects too.

---

# **14\. What Causes Memory Leaks in React Apps?**

## **Common causes**

Uncleared timers  
Unremoved event listeners  
Unclosed WebSocket connections  
API calls updating unmounted components  
Large data stored in global state  
Subscriptions not cleaned up

## **Example fix**

React.useEffect(() \=\> {  
 const timer \= setInterval(() \=\> {  
   console.log("Running");  
 }, 1000);

 return () \=\> clearInterval(timer);  
}, \[\]);

## **Interview answer**

React memory leaks usually happen when effects are not cleaned up. I prevent them by clearing timers, removing listeners, aborting API calls, unsubscribing from sockets, and avoiding unnecessary global references.

---

# **15\. Explain Repaint vs Reflow vs Compositing**

## **Reflow**

Browser recalculates layout.

Triggered by:

width  
height  
margin  
padding  
font-size  
DOM changes

## **Repaint**

Browser redraws pixels without changing layout.

Triggered by:

color  
background-color  
visibility  
box-shadow

## **Compositing**

Browser moves already-painted layers.

Efficient properties:

transform  
opacity

## **Interview answer**

Reflow recalculates layout and is expensive. Repaint redraws visual styles. Compositing is usually cheaper because the browser can move layers using GPU. For animations, prefer `transform` and `opacity`.

---

# **16\. How Does React Batching Improve Rendering?**

## **Meaning**

React batching groups multiple state updates into one render.

setCount((prev) \=\> prev \+ 1);  
setName("Surya");  
setOpen(true);

Instead of rendering three times, React can render once.

## **Interview answer**

React batching improves performance by combining multiple state updates into a single render cycle. This reduces unnecessary DOM work and makes UI updates more efficient.

---

# **17\. Explain Debounce and Throttle with Examples**

## **Debounce**

Runs after the user stops triggering the event.

function debounce\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 delay: number  
): (...args: Parameters\<T\>) \=\> void {  
 let timer: ReturnType\<typeof setTimeout\>;

 return (...args: Parameters\<T\>) \=\> {  
   clearTimeout(timer);

   timer \= setTimeout(() \=\> {  
     fn(...args);  
   }, delay);  
 };  
}

Use case:

Search input

## **Throttle**

Runs at most once in a fixed time interval.

function throttle\<T extends (...args: any\[\]) \=\> void\>(  
 fn: T,  
 limit: number  
): (...args: Parameters\<T\>) \=\> void {  
 let canRun \= true;

 return (...args: Parameters\<T\>) \=\> {  
   if (\!canRun) return;

   fn(...args);  
   canRun \= false;

   setTimeout(() \=\> {  
     canRun \= true;  
   }, limit);  
 };  
}

Use case:

Scroll event  
Resize event

## **Interview answer**

Debounce waits until events stop firing. Throttle allows execution at fixed intervals. Debounce is best for search input, throttle is best for scroll and resize events.

---

# **18\. How Does Browser Rendering Work Internally?**

## **Steps**

1\. Parse HTML → DOM  
2\. Parse CSS → CSSOM  
3\. Combine DOM \+ CSSOM → Render Tree  
4\. Layout/Reflow → calculate positions  
5\. Paint → draw pixels  
6\. Composite → combine layers on screen

## **Interview answer**

The browser parses HTML and CSS, creates DOM and CSSOM, builds the render tree, calculates layout, paints pixels, and composites layers. Performance problems usually come from blocking resources, layout recalculation, heavy JavaScript, and large paints.

---

# **19\. How Do You Optimize Bundle Size in React?**

## **Practical ways**

Code splitting  
Lazy loading routes  
Tree shaking  
Remove unused dependencies  
Import only required functions  
Use bundle analyzer  
Avoid large libraries  
Compress assets  
Use dynamic imports

## **Example**

const Chart \= React.lazy(() \=\> import("./Chart"));

## **Interview answer**

I optimize React bundle size by using code splitting, lazy loading, tree shaking, dependency cleanup, bundle analysis, and avoiding importing large libraries unnecessarily.

---

# **20\. How Do You Avoid Unnecessary Re-renders?**

## **Common techniques**

Keep state close to where it is used  
Use React.memo  
Use useMemo for expensive values  
Use useCallback for stable functions  
Avoid inline object props  
Split large components  
Avoid overusing context  
Use proper keys

## **Example**

const UserCard \= React.memo(function UserCard({  
 name,  
}: {  
 name: string;  
}): JSX.Element {  
 return \<p\>{name}\</p\>;  
});

## **Interview answer**

I avoid unnecessary re-renders by placing state correctly, memoizing components and expensive calculations, stabilizing callback references, splitting components, and avoiding unnecessary context updates.

---

# **21\. Controlled vs Uncontrolled Components**

## **Controlled**

React controls the form value.

const \[email, setEmail\] \= React.useState\<string\>("");

\<input value={email} onChange={(e) \=\> setEmail(e.target.value)} /\>;

## **Uncontrolled**

DOM controls the value.

const inputRef \= React.useRef\<HTMLInputElement\>(null);

\<input ref={inputRef} /\>;

## **Interview answer**

Controlled components store form values in React state, giving full control and validation. Uncontrolled components store values in the DOM and are accessed using refs. Controlled components are preferred for complex forms.

---

# **22\. Difference Between localStorage and sessionStorage**

## **localStorage**

Persists until manually cleared.

localStorage.setItem("theme", "dark");

## **sessionStorage**

Clears when the browser tab closes.

sessionStorage.setItem("step", "2");

## **Interview answer**

`localStorage` persists across browser sessions. `sessionStorage` lasts only for the current tab session. Both store key-value strings and should not be used for highly sensitive data.

---

# **23\. Authentication vs Authorization**

## **Authentication**

Who are you?

Example:

Login with email and password

## **Authorization**

What are you allowed to do?

Example:

Admin can delete users, normal user cannot

## **Interview answer**

Authentication verifies identity. Authorization checks permissions after identity is verified.

---

# **24\. How Do Refresh Tokens Work Internally?**

## **Meaning**

Access tokens are short-lived. Refresh tokens are longer-lived and used to get new access tokens.

## **Flow**

1\. User logs in  
2\. Server returns access token \+ refresh token  
3\. Access token is used for API calls  
4\. When access token expires, refresh token is sent  
5\. Server validates refresh token  
6\. New access token is issued  
7\. Old refresh token may be rotated

## **Interview answer**

Refresh tokens allow the app to maintain a session without asking the user to log in again. The refresh token is validated by the backend and used to issue a new access token. For security, refresh tokens should be stored in HttpOnly Secure cookies and rotated when possible.

---

# **25\. How Do You Securely Store Tokens in Frontend Apps?**

## **Best approach**

Use:

HttpOnly  
Secure  
SameSite cookies

## **Avoid**

Storing sensitive tokens in localStorage  
Exposing refresh tokens to JavaScript

## **Interview answer**

The safest approach is to store refresh tokens in HttpOnly Secure SameSite cookies so JavaScript cannot access them. Access tokens should be short-lived. Sensitive tokens should not be stored in localStorage if avoidable because XSS can expose them.

---

# **26\. Explain Race Conditions in Frontend Applications**

## **Meaning**

A race condition happens when multiple async operations finish in an unexpected order and produce incorrect UI.

## **Real-life scenario**

User searches:

"react"

Then quickly searches:

"redux"

If the `"react"` API response comes after `"redux"`, it may overwrite the correct result.

## **Fix**

Use `AbortController` or request IDs.

const controller \= new AbortController();

fetch("/api/search?q=react", {  
 signal: controller.signal,  
});

controller.abort();

## **Interview answer**

Race conditions happen when async operations complete out of order. I prevent them by cancelling stale requests, tracking request IDs, disabling duplicate actions, and ensuring only the latest response updates the UI.

---

# **27\. How Do You Cancel Ongoing API Requests in React?**

## **Use AbortController**

React.useEffect(() \=\> {  
 const controller \= new AbortController();

 async function loadData(): Promise\<void\> {  
   try {  
     const response \= await fetch("/api/users", {  
       signal: controller.signal,  
     });

     const data \= await response.json();  
     console.log(data);  
   } catch (error) {  
     if (error instanceof Error && error.name \!== "AbortError") {  
       console.error(error);  
     }  
   }  
 }

 loadData();

 return () \=\> {  
   controller.abort();  
 };  
}, \[\]);

## **Interview answer**

I cancel ongoing requests using `AbortController`. In React, I usually create the controller inside `useEffect` and abort it in the cleanup function to prevent stale updates and memory leaks.

---

# **28\. Explain Hydration Mismatch and Why It Happens**

## **Meaning**

Hydration mismatch happens when server-rendered HTML does not match the first client render.

## **Causes**

Using Date directly in render  
Using Math.random in render  
Using window/localStorage during SSR  
Different server/client data  
Invalid HTML nesting  
Theme mismatch

## **Bad example**

export default function Page(): JSX.Element {  
 return \<p\>{new Date().toLocaleTimeString()}\</p\>;  
}

## **Interview answer**

Hydration mismatch happens when the HTML generated on the server differs from the HTML React expects on the client. I avoid it by keeping server and client render deterministic, moving browser-only code into `useEffect`, and avoiding random/time-based values during SSR.

---

# **29\. How Does React Reconciliation Work Internally?**

## **Meaning**

Reconciliation is how React compares the previous virtual tree with the new virtual tree and updates only what changed.

## **Important role of keys**

{users.map((user) \=\> (  
 \<li key={user.id}\>{user.name}\</li\>  
))}

## **Interview answer**

React reconciliation compares the old and new virtual DOM trees. It determines the minimum changes needed and updates the real DOM efficiently. Keys help React identify list items correctly and avoid unnecessary remounts.

---

# **30\. Explain Browser Caching Strategies with Examples**

## **Common caching strategies**

Cache-Control  
ETag  
Last-Modified  
Service Worker cache  
CDN cache  
Memory cache  
LocalStorage cache

## **Static asset caching**

Cache-Control: public, max-age=31536000, immutable

Good for:

main.abc123.js  
logo.abc123.webp

## **API caching**

Cache-Control: private, max-age=60

## **Interview answer**

Browser caching stores assets or responses so future loads are faster. Static versioned assets can be cached long-term, while dynamic API data should use shorter cache times or validation with ETag.

---

# **31\. How Do You Debug Frontend Performance Bottlenecks?**

## **Tools**

Chrome DevTools Performance tab  
Network tab  
Lighthouse  
React DevTools Profiler  
Coverage tab  
Memory tab  
Bundle analyzer

## **Process**

Check network waterfall  
Find large JS/CSS/images  
Record performance trace  
Find long tasks  
Check unnecessary re-renders  
Check memory growth  
Analyze bundle size

## **Interview answer**

I debug performance using Network tab for loading issues, Performance tab for long tasks and rendering bottlenecks, Lighthouse for audit suggestions, React Profiler for re-renders, and bundle analyzer for large dependencies.

---

# **32\. How Would You Optimize a Slow-loading React App?**

## **Steps**

1\. Measure first using Lighthouse and DevTools  
2\. Reduce bundle size  
3\. Lazy load routes/components  
4\. Optimize images  
5\. Use CDN  
6\. Remove unused dependencies  
7\. Improve API loading  
8\. Add caching  
9\. Avoid unnecessary re-renders  
10\. Use SSR/SSG if needed

## **Interview answer**

I would first measure the problem, then reduce JS bundle size, optimize images, lazy load non-critical components, cache API data, use CDN, remove unused code, and optimize rendering with memoization and virtualization.

---

# **33\. Explain JavaScript Event Loop Step by Step**

## **Steps**

1\. JavaScript runs synchronous code on the call stack  
2\. Async tasks are sent to browser/Web APIs  
3\. Promise callbacks go to microtask queue  
4\. setTimeout callbacks go to macrotask queue  
5\. After call stack is empty, microtasks run first  
6\. Then browser may render  
7\. Then macrotasks run

## **Example**

console.log("A");

setTimeout(() \=\> console.log("B"), 0);

Promise.resolve().then(() \=\> console.log("C"));

console.log("D");

Output:

A  
D  
C  
B

## **Interview answer**

The event loop manages async execution. Synchronous code runs first, then microtasks like promises, then macrotasks like timers. This is why promises run before `setTimeout`.

---

# **34\. Synchronous vs Asynchronous JavaScript**

## **Synchronous**

Runs line by line and blocks the next line.

console.log("A");  
console.log("B");

## **Asynchronous**

Does not block execution.

console.log("A");

setTimeout(() \=\> {  
 console.log("B");  
}, 1000);

console.log("C");

Output:

A  
C  
B

## **Interview answer**

Synchronous JavaScript runs line by line and blocks further execution. Asynchronous JavaScript allows tasks like timers, API calls, and promises to complete later without blocking the main thread.

---

# **35\. How Do You Handle API Retries and Failures Gracefully?**

## **Practical approach**

Show loading state  
Handle error state  
Retry failed request  
Use exponential backoff  
Avoid infinite retries  
Show fallback UI  
Log errors  
Allow manual retry

## **Example**

async function fetchWithRetry\<T\>(  
 url: string,  
 retries: number \= 3  
): Promise\<T\> {  
 try {  
   const response \= await fetch(url);

   if (\!response.ok) {  
     throw new Error("Request failed");  
   }

   return response.json();  
 } catch (error) {  
   if (retries \<= 1\) {  
     throw error;  
   }

   return fetchWithRetry\<T\>(url, retries \- 1);  
 }  
}

## **Interview answer**

I handle API failures with proper loading, error, empty, and retry states. For retry logic, I use limited retries, exponential backoff, cancellation, and user-friendly fallback UI.

---

# **36\. Explain JWT Authentication End-to-End with Refresh Flow**

## **Flow**

1\. User logs in  
2\. Backend validates credentials  
3\. Backend issues access token and refresh token  
4\. Frontend calls APIs using access token  
5\. Access token expires  
6\. Frontend calls refresh endpoint  
7\. Backend validates refresh token  
8\. Backend issues new access token  
9\. If refresh fails, user logs in again

## **Interview answer**

JWT auth uses an access token for API authorization and a refresh token to renew sessions. Access tokens should be short-lived. Refresh tokens should be stored securely, preferably in HttpOnly cookies, and rotated to reduce risk.

---

# **37\. How Do Service Workers Improve Frontend Applications?**

## **Meaning**

A service worker is a background script that can intercept network requests, cache files, and support offline behavior.

## **Benefits**

Offline support  
Asset caching  
Background sync  
Push notifications  
Faster repeat visits  
Progressive Web App support

## **Interview answer**

Service workers improve frontend apps by caching static assets and API responses, enabling offline support, reducing network dependency, supporting push notifications, and improving repeat load performance.

---

# **38\. How Would You Design State Management for Large Applications?**

## **Approach**

Separate state by type:

Server state → React Query / RTK Query / SWR  
Global UI state → Redux/Zustand/Context  
Local component state → useState/useReducer  
Form state → React Hook Form/Formik  
URL state → query params

## **Interview answer**

For large apps, I separate state based on ownership. Server data should be cached with React Query or RTK Query. Global UI/auth state can use Redux or Zustand. Local UI state stays inside components. This avoids unnecessary complexity.

---

# **39\. Explain Accessibility Best Practices in Frontend Development**

## **Best practices**

Use semantic HTML  
Use proper labels  
Support keyboard navigation  
Maintain focus management  
Use alt text for images  
Ensure color contrast  
Use ARIA only when needed  
Test with screen readers  
Do not remove focus outline blindly

## **Example**

\<label for="email"\>Email\</label\>  
\<input id="email" type="email" /\>

## **Interview answer**

Accessibility means making apps usable for everyone, including screen reader and keyboard users. I use semantic HTML, labels, alt text, keyboard support, focus management, proper contrast, and ARIA only when native HTML is not enough.

---

# **40\. Difference Between SSR, CSR, SSG, ISR, and Hydration**

## **CSR**

Browser renders using JavaScript.

## **SSR**

Server renders HTML per request.

## **SSG**

HTML generated at build time.

## **ISR**

Static page regenerated after a defined interval.

## **Hydration**

React attaches interactivity to server-rendered HTML.

## **Interview answer**

CSR renders in the browser. SSR renders fresh HTML on the server. SSG creates static HTML during build. ISR updates static pages after deployment. Hydration makes server-rendered HTML interactive on the client.

---

# **41\. How Do You Implement Infinite Scrolling Efficiently?**

## **Best approach**

Use `IntersectionObserver`.

const observerRef \= React.useRef\<HTMLDivElement \| null\>(null);

React.useEffect(() \=\> {  
 const observer \= new IntersectionObserver((entries) \=\> {  
   if (entries\[0\].isIntersecting) {  
     loadMore();  
   }  
 });

 if (observerRef.current) {  
   observer.observe(observerRef.current);  
 }

 return () \=\> observer.disconnect();  
}, \[\]);

## **Important optimizations**

Use pagination cursor  
Prevent duplicate requests  
Show loader  
Handle end state  
Virtualize long lists  
Cancel stale requests

## **Interview answer**

I implement infinite scrolling using IntersectionObserver, cursor-based pagination, duplicate request prevention, loading states, and virtualization for very large lists.

---

# **42\. What Happens Internally When a User Types a URL in the Browser?**

## **Steps**

1\. Browser checks cache  
2\. DNS resolves domain to IP  
3\. TCP connection is created  
4\. TLS handshake happens for HTTPS  
5\. Browser sends HTTP request  
6\. Server responds with HTML  
7\. Browser parses HTML  
8\. CSS, JS, images are downloaded  
9\. DOM and CSSOM are built  
10\. Render tree is created  
11\. Layout, paint, and compositing happen  
12\. JavaScript runs and page becomes interactive

## **Interview answer**

When a URL is entered, the browser resolves DNS, establishes a secure connection, requests the page, downloads resources, builds DOM and CSSOM, performs layout and paint, executes JavaScript, and finally makes the page interactive.

---

# **43\. Explain Frontend Security Vulnerabilities Developers Should Know**

## **Important vulnerabilities**

XSS  
CSRF  
Clickjacking  
Insecure token storage  
CORS misconfiguration  
Dependency vulnerabilities  
Open redirects  
Sensitive data exposure  
Injection through unsafe HTML

## **XSS example**

Dangerous:

\<div dangerouslySetInnerHTML={{ \_\_html: userInput }} /\>

## **Prevention**

Escape user input  
Avoid unsafe HTML injection  
Use CSP  
Use HttpOnly cookies  
Validate data on backend  
Use SameSite cookies  
Audit dependencies

## **Interview answer**

Frontend developers should understand XSS, CSRF, insecure token storage, CORS issues, clickjacking, dependency vulnerabilities, and sensitive data exposure. Security should be handled with safe rendering, secure cookies, CSP, validation, and dependency scanning.

---

# **44\. How Do You Monitor Frontend Applications in Production?**

## **Monitor**

JavaScript errors  
Unhandled promise rejections  
API failures  
Core Web Vitals  
Page load time  
User sessions  
Browser/device issues  
Memory usage

## **Tools**

Sentry  
Datadog  
New Relic  
LogRocket  
Bugsnag  
Google Analytics  
OpenTelemetry

## **Interview answer**

I monitor frontend apps using error tracking, performance monitoring, API failure logs, Core Web Vitals, source maps, and real-user monitoring tools. This helps identify production bugs that may not appear locally.

---

# **45\. How Would You Optimize an Ecommerce Product Listing Page?**

## **Key optimizations**

Use pagination or infinite scroll  
Virtualize large lists  
Optimize product images  
Use CDN  
Lazy load below-the-fold images  
Cache filters/categories  
Debounce search  
Use skeleton loaders  
Prefetch product detail pages  
Avoid unnecessary re-renders  
Use SEO-friendly rendering

## **Interview answer**

I would optimize a product listing page by using image optimization, CDN, pagination or virtualization, debounced search, cached filters, lazy loading, skeleton states, and SSR/SSG for SEO-critical pages.

---

# **46\. Tell Me About a Difficult Production Bug You Solved Recently**

## **How to answer**

Use the STAR format:

Situation  
Task  
Action  
Result

## **Sample answer**

In one production issue, users reported that the dashboard became slow after keeping it open for a long time.

I investigated using Chrome DevTools Memory tab and noticed memory kept increasing after navigating between pages. The issue was caused by an event listener and interval that were created inside a React component but not cleaned up on unmount.

I fixed it by adding cleanup logic inside useEffect, clearing the interval, removing the event listener, and adding tests to prevent regression.

After deployment, memory usage became stable and the dashboard no longer slowed down during long sessions.

## **Interview answer**

Pick a real bug if possible. Explain how you reproduced it, debugged it, found the root cause, fixed it, and prevented it from happening again.

---

# **47\. How Would You Architect a Scalable Frontend Application?**

## **Architecture**

src/  
├── app/  
│   ├── providers/  
│   ├── routes/  
│   └── store/  
│  
├── features/  
│   ├── auth/  
│   ├── dashboard/  
│   ├── users/  
│   └── reports/  
│  
├── shared/  
│   ├── components/  
│   ├── hooks/  
│   ├── utils/  
│   └── types/  
│  
├── services/  
│   └── api/  
│  
└── styles/

## **Principles**

Feature-based structure  
Reusable component library  
TypeScript  
Clear API layer  
Centralized error handling  
Role-based access  
Testing strategy  
Performance monitoring  
Accessibility standards  
Scalable state management  
CI/CD checks

## **Interview answer**

I would architect a scalable frontend using feature-based folders, shared reusable components, TypeScript, a clear API layer, scalable state management, route-level code splitting, testing, accessibility standards, error logging, and performance monitoring.

---

# **Final Quick Revision**

Hoisting: declarations prepared before execution.  
Closure: function remembers outer scope.  
React Fiber: React’s interruptible rendering engine.  
Code splitting: split JS into smaller chunks.  
Lazy loading: load only when needed.  
Tree shaking: remove unused code.  
CORS: backend permission for cross-origin requests.  
UI jank: main thread blocked.  
Stale closure: callback captures old state.  
Optimistic UI: update UI before server confirms.  
CSR: browser renders.  
SSR: server renders.  
Prototype: object inherits from another object.  
Shallow copy: first level only.  
Deep copy: nested copy too.  
Memory leak: references not cleaned.  
Reflow: layout recalculation.  
Repaint: redraw pixels.  
Compositing: GPU layer composition.  
Batching: group state updates.  
Debounce: wait until user stops.  
Throttle: run at intervals.  
Hydration mismatch: server/client HTML mismatch.  
Reconciliation: React compares old/new trees.  
Caching: reuse stored resources.  
Service worker: background caching/offline layer.  
Authentication: who you are.  
Authorization: what you can do.  
Refresh token: renews access token.  
Secure token storage: HttpOnly Secure SameSite cookies.  
Race condition: async result order problem.  
Infinite scroll: IntersectionObserver \+ pagination \+ virtualization.  
Frontend security: XSS, CSRF, token leaks, CORS, clickjacking.  
Scalable frontend: feature structure \+ shared UI \+ testing \+ monitoring.

# **1\. Tell me about yourself**

## **What interviewer checks**

They want to know your background, frontend skills, project experience, communication ability, and whether you fit the role.

## **Strong answer**

Thank you for the opportunity.

I am a frontend developer with experience in building scalable, responsive, and user-friendly web applications using React, TypeScript, Next.js, Redux/RTK Query, REST APIs, and modern UI libraries.

In my recent work, I have been involved in developing frontend modules such as dashboards, authentication flows, role-based UI, tables, forms, reusable components, and API-integrated pages. I focus on writing clean, maintainable code, handling loading and error states properly, improving performance, and making the UI responsive and accessible.

I also have experience collaborating with backend developers, debugging production issues, and converting business requirements into practical frontend features.

Currently, I am preparing for a frontend role where I can contribute to enterprise-level applications, improve user experience, and continue growing in React, Next.js, testing, performance, and cloud-based product development.

## **Short version**

I am a frontend developer experienced in React, TypeScript, Next.js, Redux, API integration, responsive UI, and reusable component development. I enjoy building clean, scalable, and user-focused interfaces and I am looking for an opportunity to contribute to enterprise-level frontend applications.  
---

# **2\. Why IBM?**

## **What interviewer checks**

They want to see whether you know IBM beyond just the name.

## **Strong answer**

I want to join IBM because it is one of the most respected technology companies globally, with strong work in enterprise software, hybrid cloud, AI, automation, consulting, and large-scale digital transformation.

For me, IBM is attractive because frontend work here is not only about building screens. It is about building reliable, accessible, scalable interfaces for real enterprise users and clients.

I am also interested in IBM’s focus on hybrid cloud and AI-driven solutions. As a frontend developer, I would like to work on products where user experience, performance, security, and scalability matter at enterprise scale.

I believe IBM would give me the right environment to improve technically, work with experienced teams, and contribute to meaningful business applications.

## **IBM-specific keywords to include**

Enterprise applications  
Hybrid cloud  
AI  
Automation  
Client impact  
Scalable systems  
Innovation  
Learning culture

IBM says it works across AI, automation, and hybrid cloud, and its careers page highlights client outcomes through hybrid cloud and AI offerings.

---

# **3\. Why this frontend role?**

## **Strong answer**

I am interested in this frontend role because I enjoy building the part of the application that users directly interact with. Frontend development combines logic, performance, accessibility, design understanding, and user experience.

This role matches my skills in React, TypeScript, Next.js, state management, API integration, testing, and responsive UI development.

I also like that frontend work requires collaboration with backend teams, designers, QA, and product teams. I want to contribute to building reliable and scalable interfaces that solve real user problems.

## **Short version**

This role fits my skills and interests because I enjoy building user-facing applications with React, TypeScript, performance optimization, accessibility, and clean component architecture.  
---

# **4\. Explain your current project**

## **Structure to answer**

Project purpose  
Users of the project  
Tech stack  
Your modules  
Impact

## **Strong answer**

My current project is a web-based application where users can manage different modules through a modern frontend interface.

The frontend is built using React/Next.js with TypeScript. We use reusable components, API integration, state management, forms, tables, authentication, and role-based UI handling.

The application includes features like login flow, dashboard pages, list and detail pages, search, pagination, modals, form validation, and different UI states like loading, success, error, and empty states.

My responsibility is mainly on the frontend side. I work on converting requirements into UI, integrating APIs, managing state, handling responsive design, fixing UI bugs, and improving performance and maintainability.

The goal of the project is to provide users with a smooth, reliable, and scalable interface for managing their daily workflows.

## **More technical version**

The project is a React/Next.js TypeScript application with modular frontend architecture. We use feature-based folders, reusable components, API services, state management, protected routes, and responsive layouts. I worked on frontend modules involving forms, tables, filters, authentication, role-based rendering, and API-driven UI.  
---

# **5\. What was your role in your project?**

## **Strong answer**

My role was frontend development. I was responsible for building reusable UI components, implementing pages from requirements or designs, integrating backend APIs, managing frontend state, handling validation, and fixing bugs.

I also worked on improving code structure, splitting components properly, handling loading and error states, and making the UI responsive across devices.

Apart from development, I collaborated with backend developers to understand API contracts, with QA to fix issues, and with the team to estimate tasks and deliver features on time.

## **Best points to mention**

Built reusable components  
Integrated APIs  
Managed state  
Handled forms and validation  
Implemented responsive UI  
Fixed production bugs  
Collaborated with backend/QA  
Improved performance  
---

# **6\. What challenges did you face?**

## **Strong answer**

One challenge I faced was handling complex UI states while integrating APIs. For example, a page may need to handle loading, success, error, empty data, pagination, search, and user permissions together.

Initially, this made the component large and difficult to maintain. I solved it by separating the logic into smaller components and hooks, keeping API logic separate, and creating reusable components for table, loading, error, and empty states.

This made the code easier to understand, easier to test, and easier for other developers to maintain.

## **Another good example**

Another challenge was debugging a production UI issue that was not easily reproducible locally. I used browser DevTools, console logs, API response checking, and step-by-step debugging to identify the root cause. After fixing it, I also added better error handling so similar issues would be easier to detect in the future.  
---

# **7\. How did you handle production bugs?**

## **Strong answer**

When handling production bugs, I first try to understand the impact and priority. Then I reproduce the issue using the same steps, browser, device, user role, or data condition.

After reproducing it, I check browser console errors, network requests, API responses, and recent code changes. Once I identify the root cause, I make the smallest safe fix, test it locally, and verify the affected flow.

After deployment, I monitor the fix and also think about prevention, such as adding validation, better error handling, test cases, or logging.

## **Step-by-step answer**

1\. Understand impact  
2\. Reproduce the issue  
3\. Check console/network/API response  
4\. Identify root cause  
5\. Fix safely  
6\. Test affected and related flows  
7\. Deploy and monitor  
8\. Add prevention if needed  
---

# **8\. Describe a conflict with a teammate**

## **Best answer style**

Do not blame the teammate. Show maturity.

## **Strong answer**

In one situation, there was a difference of opinion between me and a teammate about how to structure a frontend module. I preferred splitting the code into smaller reusable components, while my teammate wanted to keep it in one file to finish faster.

Instead of arguing, I discussed the pros and cons with them. I explained that a smaller structure may take slightly more time initially but would make the code easier to maintain and debug later.

We agreed on a balanced approach: complete the urgent functionality first, but still separate the most reusable parts into smaller components. This helped us meet the deadline without creating too much technical debt.

From that experience, I learned that conflict should be handled with discussion, reasoning, and focus on the project goal, not personal preference.

## **Interview answer**

I handle conflicts by listening first, understanding the other person’s reasoning, explaining my point with technical reasons, and choosing the solution that is best for the project.  
---

# **9\. How do you handle tight deadlines?**

## **Strong answer**

When there is a tight deadline, I first clarify the priority and scope. I identify what is must-have and what can be improved later.

Then I break the work into smaller tasks, estimate them, and focus on delivering the highest-priority functionality first. I also communicate early if something is risky or blocked.

I avoid making large unnecessary changes during tight deadlines. My focus is to deliver a stable solution, test the important flows, and document any follow-up improvements if needed.

## **Good keywords**

Prioritization  
Scope clarity  
Communication  
Small deliverables  
Avoid overengineering  
Risk identification  
Testing critical flows  
---

# **10\. Are you comfortable working with clients?**

## **Strong answer**

Yes, I am comfortable working with clients. I understand that client communication requires clarity, patience, and ownership.

When discussing with clients, I try to understand the business requirement first, then clarify technical feasibility, timelines, and possible trade-offs.

If there is any issue, I believe in communicating early instead of waiting until the last moment. I am comfortable explaining technical topics in simple language and taking feedback professionally.

## **Short version**

Yes, I am comfortable working with clients. I can understand requirements, explain technical points clearly, handle feedback professionally, and communicate progress or blockers on time.  
---

# **11\. Are you comfortable with hybrid/cloud projects?**

## **Strong answer**

Yes, I am comfortable working on hybrid or cloud-based projects.

From the frontend side, I understand that cloud-based projects often involve API-driven architecture, authentication, role-based access, deployment environments, performance, monitoring, and secure communication between frontend and backend services.

I may not claim to be a cloud infrastructure expert, but I am comfortable working in cloud-based application environments and collaborating with backend, DevOps, and cloud teams.

I am also interested in learning more because IBM has strong focus areas around hybrid cloud and AI-driven enterprise solutions.

IBM’s public materials consistently describe the company around AI, automation, and hybrid cloud, so this is a good alignment point.

---

# **12\. Are you open to relocation?**

## **Safe answer if you are open**

Yes, I am open to relocation depending on the role, project requirement, and company policy. I am flexible and willing to move if it helps me contribute better to the team and grow professionally.

## **If you prefer not immediately**

Currently, I would prefer my present location, but I am open to discussing relocation depending on the project requirement, role, timeline, and company policy.

## **If hybrid is possible**

I am comfortable with hybrid work. For relocation, I am open to discussing it based on business need and project expectations.  
---

# **13\. What are your salary expectations?**

## **Best safe answer**

I am open to a fair compensation based on the role, responsibilities, company standards, and my skills. My main priority is the right opportunity where I can contribute and grow.

That said, I would be happy to discuss compensation based on the overall offer structure and market standards.

## **If they force a number**

Based on my experience and market standards, I am expecting something in the range of \[your expected range\], but I am flexible depending on the role, learning opportunity, benefits, and overall compensation structure.

## **Important tip**

Give a **range**, not one fixed number.

---

# **14\. Why are you leaving your current company?**

## **Best positive answer**

I am grateful for my current experience because I learned a lot and worked on practical frontend challenges.

Now I am looking for a role where I can work on larger-scale applications, improve my skills in React, Next.js, testing, performance, and enterprise frontend architecture, and contribute to more challenging projects.

I see this opportunity as a better match for my long-term growth.

## **Avoid saying**

Bad management  
Low salary only  
Too much pressure  
I do not like my team  
No learning at all

Even if true, say it professionally.

## **Good version if salary is also a reason**

Growth is my main reason. I am looking for better technical exposure, larger-scale projects, and a role that aligns with my career goals. Compensation is also a factor, but learning and long-term growth are my main priorities.  
---

# **15\. Where do you see yourself in 5 years?**

## **Strong answer**

In the next five years, I see myself growing into a strong senior frontend engineer or frontend lead who can design scalable UI architecture, mentor junior developers, and contribute to important technical decisions.

I want to become stronger in React, Next.js, performance optimization, testing, accessibility, system design, and cloud-based frontend applications.

My goal is not only to write code but also to understand business requirements, build reliable solutions, and help the team deliver high-quality products.

## **Short version**

In five years, I see myself as a strong senior frontend engineer or technical lead, capable of designing scalable frontend systems, mentoring others, and contributing to enterprise-level products.  
---

# **Final HR Quick Revision**

Tell me about yourself:  
Frontend developer, React/TypeScript/Next.js, API integration, reusable UI, performance, teamwork.

Why IBM:  
Enterprise technology, hybrid cloud, AI, automation, client impact, learning culture.

Why frontend:  
User-facing impact, UI logic, performance, accessibility, design-to-code.

Current project:  
Purpose, tech stack, modules, your contribution, impact.

Your role:  
Frontend development, API integration, state, forms, reusable components, bug fixing.

Challenges:  
Complex UI states, API issues, production bugs, maintainability.

Production bugs:  
Reproduce, inspect console/network, find root cause, fix, test, monitor.

Conflict:  
Listen, discuss trade-offs, choose project-first solution.

Tight deadline:  
Prioritize, clarify scope, communicate risks, deliver stable must-have features.

Clients:  
Comfortable with clear, simple, professional communication.

Hybrid/cloud:  
Comfortable working in API-driven, cloud-based project environments.

Relocation:  
Flexible depending on role and company policy.

Salary:  
Open to fair market compensation; give range if required.

Leaving:  
Growth, larger projects, better technical exposure.

5 years:  
Senior frontend engineer / frontend lead with architecture and mentoring ability.  
