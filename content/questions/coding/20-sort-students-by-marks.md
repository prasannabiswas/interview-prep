---
id: coding-sort-students-by-marks
title: Sort a list of students by marks, highest first. What happens to students who have the same marks?
alsoAsked: Sort an array of objects (students by marks)
followUps:
  - q: How would you break ties, for example by name when marks are equal?
    a: >-
      Compare marks first and fall back to the name only when they are equal: return `a.marks > b.marks` if the marks
      differ, otherwise `a.name < b.name`. You can also compare tuples, `tie(b.marks, a.name) < tie(a.marks, b.name)`,
      which gives marks descending, then names ascending.
  - q: Why does the comparator use `>` and not `>=`?
    a: >-
      `std::sort` requires a strict weak ordering, so the comparator must return false for equal elements. Using `>=`
      breaks that rule and is undefined behaviour; with many equal values it can crash or read out of bounds.
  - q: How would you write this in JavaScript?
    a: >-
      `students.sort((a, b) => b.marks - a.marks)` sorts highest first. Unlike C++, the comparator returns a number
      (negative, zero or positive), not a boolean, and `Array.prototype.sort` is guaranteed stable since ES2019, so
      equal marks keep their original order. `sort` mutates the array; use `toSorted` to get a sorted copy.
difficulty: easy
tags: [implementation, arrays, objects, algorithms]
order: 20
answer: >-
  Call `sort` with a comparator lambda that returns `a.marks > b.marks`, which orders students from the highest marks
  to the lowest. It is O(n log n) time. `std::sort` is not stable, so students with equal marks may swap places;
  `stable_sort` keeps their original order.
---

### Solution

```cpp title="C++"
#include <bits/stdc++.h>
using namespace std;

struct Student {
  string name;
  int marks;
};

void sortStudentsByMarks(vector<Student>& students) {
  sort(students.begin(), students.end(), [](const Student& a, const Student& b) {
    return a.marks > b.marks;
  });
}
```
