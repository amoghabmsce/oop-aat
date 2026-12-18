import React, { createContext, useContext, useState } from 'react';

const ActingAsContext = createContext({
  actingStudentId: null,
  actingStudent: null,
  students: [],
  setActingStudentId: () => {},
  setStudents: () => {},
});

export function ActingAsProvider({ children }) {
  const [students, setStudents] = useState([]);
  const [actingStudentId, setActingStudentId] = useState(null);

  const actingStudent =
    students.find((s) => Number(s.student_id) === Number(actingStudentId)) || students[0] || null;

  return (
    <ActingAsContext.Provider
      value={{
        actingStudentId: actingStudent ? actingStudent.student_id : actingStudentId,
        actingStudent,
        students,
        setActingStudentId,
        setStudents,
      }}
    >
      {children}
    </ActingAsContext.Provider>
  );
}

export function useActingAs() {
  return useContext(ActingAsContext);
}
