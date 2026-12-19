import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';

interface Page<T> {
  readonly elements: T[];
  readonly total: number;
}

export interface SchoolClass {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
}

export interface Course {
  readonly id: string;
  readonly title: string;
}

export interface Program {
  readonly id: string;
  readonly title: string;
}

export interface ClassProgram extends Program {
  readonly teachings: { readonly courseId: string; readonly annualHours: number }[];
}

export interface TeacherAccount {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly active: boolean;
}

export interface ScheduledSession {
  readonly id: string;
  readonly courseId: string;
  readonly teacherUserId: string | null;
  readonly date: string;
  readonly startTime: string;
  readonly durationMinutes: number;
}

interface SessionChanges {
  readonly date: string;
  readonly startTime: string;
  readonly durationMinutes?: number;
  readonly teacherUserId?: string;
}

const PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class PlanningApi {
  private readonly graphql = inject(ClientGraphql);

  classes(): Observable<SchoolClass[]> {
    return this.allPages((page) =>
      this.graphql
        .run<{ schoolClasses: Page<SchoolClass> }>(
          `query ($filter: SchoolClassFilterInput!) {
          schoolClasses(filter: $filter) { total elements { id name description } }
        }`,
          { filter: { page, pageSize: PAGE_SIZE } },
        )
        .pipe(map(({ schoolClasses }) => schoolClasses)),
    );
  }

  courses(): Observable<Course[]> {
    return this.graphql
      .run<{ courses: Course[] }>('{ courses { id title } }')
      .pipe(map(({ courses }) => courses));
  }

  teachers(): Observable<TeacherAccount[]> {
    return this.allPages((page) =>
      this.graphql
        .run<{ users: Page<TeacherAccount> }>(
          `query ($filter: UserFilterInput!) {
          users(filter: $filter) { total elements { id firstName lastName active } }
        }`,
          { filter: { page, pageSize: PAGE_SIZE, role: 'TEACHER' } },
        )
        .pipe(map(({ users }) => users)),
    );
  }

  programs(): Observable<Program[]> {
    return this.allPages((page) =>
      this.graphql
        .run<{ programs: Page<Program> }>(
          `query ($filter: ProgramFilterInput!) {
          programs(filter: $filter) { total elements { id title } }
        }`,
          { filter: { page, pageSize: PAGE_SIZE } },
        )
        .pipe(map(({ programs }) => programs)),
    );
  }

  classProgram(id: string): Observable<ClassProgram | null> {
    return this.graphql
      .run<{ schoolClass: { program: ClassProgram | null } }>(
        `query ($id: ID!) {
        schoolClass(id: $id) { program { id title teachings { courseId annualHours } } }
      }`,
        { id },
      )
      .pipe(map(({ schoolClass }) => schoolClass.program));
  }

  week(classId: string, weekOf: string): Observable<ScheduledSession[]> {
    return this.allPages((page) =>
      this.graphql
        .run<{ classSessions: Page<ScheduledSession> }>(
          `query ($classId: ID!, $weekOf: String!, $filter: SessionFilterInput!) {
          classSessions(classId: $classId, weekOf: $weekOf, filter: $filter) {
            total elements { id courseId teacherUserId date startTime durationMinutes }
          }
        }`,
          { classId, weekOf, filter: { page, pageSize: PAGE_SIZE } },
        )
        .pipe(map(({ classSessions }) => classSessions)),
    );
  }

  schedule(classId: string, courseId: string, changes: SessionChanges): Observable<unknown> {
    return this.graphql.run(
      'mutation ($input: ScheduleSessionInput!) { scheduleSession(input: $input) { id } }',
      { input: { classId, courseId, ...changes } },
    );
  }

  reschedule(id: string, input: SessionChanges): Observable<unknown> {
    return this.graphql.run(
      'mutation ($id: ID!, $input: UpdateSessionInput!) { updateSession(id: $id, input: $input) { id } }',
      { id, input },
    );
  }

  cancel(id: string): Observable<unknown> {
    return this.graphql.run('mutation ($id: ID!) { cancelSession(id: $id) { id } }', { id });
  }

  createClass(input: { name: string; description?: string }): Observable<string> {
    return this.graphql
      .run<{ createSchoolClass: { id: string } }>(
        'mutation ($input: CreateSchoolClassInput!) { createSchoolClass(input: $input) { id } }',
        { input },
      )
      .pipe(map(({ createSchoolClass }) => createSchoolClass.id));
  }

  createCourse(data: {
    title: string;
    description: string;
    hourlyRate: number;
  }): Observable<unknown> {
    return this.graphql.run(
      'mutation ($data: CreateCourseInput!) { createCourse(data: $data) { id } }',
      { data },
    );
  }

  createProgram(title: string): Observable<string> {
    return this.graphql
      .run<{ createProgram: { id: string } }>(
        'mutation ($input: CreateProgramInput!) { createProgram(input: $input) { id } }',
        { input: { title } },
      )
      .pipe(map(({ createProgram }) => createProgram.id));
  }

  assignProgram(classId: string, programId: string): Observable<unknown> {
    return this.graphql.run(
      'mutation ($input: AssignProgramInput!) { assignProgramToClass(input: $input) { id } }',
      { input: { classId, programId } },
    );
  }

  addTeaching(id: string, courseId: string, annualHours: number): Observable<unknown> {
    return this.graphql.run(
      'mutation ($id: ID!, $input: AddTeachingInput!) { addProgramTeaching(id: $id, input: $input) { id } }',
      { id, input: { courseId, annualHours } },
    );
  }

  private allPages<T>(load: (page: number) => Observable<Page<T>>): Observable<T[]> {
    return load(1).pipe(
      expand(({ total }, index) => ((index + 1) * PAGE_SIZE < total ? load(index + 2) : EMPTY)),
      reduce((elements, page) => elements.concat(page.elements), [] as T[]),
    );
  }
}
