import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { chapterById, ChapterPager, useMarkVisited, useProgressContext } from '../lib/chapters';
import { PageHeader } from './ui';

export function ChapterShell({
  chapterId,
  title,
  intro,
  right,
  children,
}: {
  chapterId: string;
  title: ReactNode;
  intro: ReactNode;
  right?: ReactNode;
  children: ReactNode;
}) {
  const chapter = chapterById(chapterId);
  const progress = useProgressContext();
  useMarkVisited(chapterId, progress.markVisited);
  return (
    <div>
      <PageHeader chapter={chapter} title={title} intro={intro} right={right} />
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
      >
        {children}
      </motion.div>
      <ChapterPager currentId={chapterId} progress={progress} />
    </div>
  );
}
