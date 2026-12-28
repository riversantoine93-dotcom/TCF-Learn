import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {courseThumbnails} from '@/lib/learning/course-thumbnails';
import {isCurriculumPreview} from '@/lib/learning/curriculum-preview';
import {CATEGORY_LABELS, type LearningCourse} from '@/lib/learning/types';
import '../curriculum-preview.css';
import './thumbnails.css';

export const dynamic = 'force-dynamic';
export const metadata:Metadata = {
  title:'Course Thumbnail Review | TCF Learn',
  robots:{index:false,follow:false},
};

const categories = Object.keys(courseThumbnails) as LearningCourse['category'][];

export default function ThumbnailReview() {
  if (!isCurriculumPreview()) notFound();

  return <main className="curriculum-review">
    <header className="curriculum-banner">
      <p>TCF LEARN · APPROVAL PREVIEW</p>
      <h1>Course thumbnail review</h1>
      <p>The backpack illustration appears on all 10 Teen &amp; Young Adult course cards.</p>
    </header>
    <div className="thumbnail-review-grid" aria-label="Compare course thumbnails">
      {categories.map(category => <figure key={category}>
        <img src={courseThumbnails[category]} width={1440} height={810}
          alt={category === 'youth' ? 'Backpack, notebook, and gold arrow on a black background' : ''}/>
        <figcaption>{CATEGORY_LABELS[category]}</figcaption>
      </figure>)}
    </div>
    <Link className="thumbnail-catalog-link" href="/courses?category=youth">
      View all 10 Teen &amp; Young Adult course cards →
    </Link>
  </main>;
}
