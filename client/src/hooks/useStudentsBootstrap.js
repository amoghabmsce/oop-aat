import { useEffect } from 'react';
import { dbmsApi } from '../api/dbmsApi.js';
import { useActingAs } from '../context/ActingAsContext.jsx';

export function useStudentsBootstrap() {
  const { setStudents, actingStudentId, setActingStudentId } = useActingAs();

  useEffect(() => {
    let active = true;
    dbmsApi.students
      .list({ limit: 100, sort: 'name_asc' })
      .then((res) => {
        if (!active) return;
        const rows = res.data || [];
        setStudents(rows);
        if (!actingStudentId && rows.length > 0) {
          setActingStudentId(rows[0].student_id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setStudents, actingStudentId, setActingStudentId]);
}
