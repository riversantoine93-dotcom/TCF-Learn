import {mkdirSync, writeFileSync} from 'node:fs';
import {buildYoungAdultCurriculum} from './build-young-adult-curriculum.mjs';

const {courses,lessons} = buildYoungAdultCurriculum();
const literal = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
const slugs = literal(courses.map(course => course.slug));
const sql = `begin;
alter table public.learning_courses
  drop constraint if exists learning_courses_category_check,
  drop constraint if exists learning_courses_lesson_count_check,
  add constraint learning_courses_category_check check(category in ('trades','technology','reentry','youth')),
  add constraint learning_courses_lesson_count_check
    check((category = 'youth' and lesson_count = 6) or (category <> 'youth' and lesson_count >= 15));

with ordered as (
  select item, ordinality from jsonb_array_elements(${literal(courses)}) with ordinality as t(item, ordinality)
), last_existing as (
  select coalesce(max(sort_order), -1) as sort_order
  from public.learning_courses where category <> 'youth'
)
insert into public.learning_courses
  (slug,title,description,category,duration_minutes,lesson_count,outline,legacy_url,published,sort_order)
select public_course.slug, public_course.title, public_course.description, public_course.category,
  public_course.duration_minutes, public_course.lesson_count, public_course.outline, public_course.legacy_url,
  true, last_existing.sort_order + ordered.ordinality
from ordered
cross join last_existing
cross join lateral jsonb_populate_record(null::public.learning_courses, ordered.item) public_course
on conflict(slug) do update set title=excluded.title, description=excluded.description,
  category=excluded.category, duration_minutes=excluded.duration_minutes, lesson_count=excluded.lesson_count,
  outline=excluded.outline, legacy_url=excluded.legacy_url, published=excluded.published;

insert into public.learning_lessons (course_slug,number,title,content)
select course_slug,number,title,content
from jsonb_populate_recordset(null::public.learning_lessons,${literal(lessons)})
on conflict(course_slug,number) do update set title=excluded.title, content=excluded.content;

-- Extend existing full-catalog organization plans. Respect custom catalogs
-- and leave all existing course and learner access rows unchanged.
with full_catalog as (
  select o.id from public.organizations o
  where o.status='active'
    and (select count(*) from public.learning_courses c where c.published and c.category <> 'youth') = 30
    and not exists (
      select 1 from public.learning_courses c
      where c.published and c.category <> 'youth' and not exists (
        select 1 from public.organization_course_access a
        where a.organization_id=o.id and a.course_slug=c.slug and a.active
      )
    )
)
insert into public.organization_course_access(organization_id,course_slug,active)
select f.id, course_slug, true from full_catalog f
cross join jsonb_array_elements_text(${slugs}) as youth(course_slug)
on conflict(organization_id,course_slug) do nothing;

insert into public.enrollments(user_id,organization_id,course_slug,active,payment_status,amount_paid,currency)
select m.user_id, m.organization_id, a.course_slug, true, 'organization', 0, 'usd'
from public.organization_memberships m
join public.organizations o on o.id=m.organization_id and o.status='active'
join public.organization_course_access a on a.organization_id=m.organization_id and a.active
where m.status='active' and m.role='learner' and m.user_id is not null
  and a.course_slug in (select jsonb_array_elements_text(${slugs}))
  and not exists (
    select 1 from public.enrollments e
    where e.user_id=m.user_id and e.organization_id=m.organization_id and e.course_slug=a.course_slug
  )
on conflict do nothing;

commit;
`;
mkdirSync('.task-seed',{recursive:true});
writeFileSync('.task-seed/young-adult-release.sql',sql);
console.log('Prepared the 10-course, 60-lesson release SQL. No database connection was made.');
