import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */
const sidebars: SidebarsConfig = {
  tutorialSidebar: [
    'introduction',
    'problem-solving',
    {
      type: 'category',
      label: 'AI Report',
      collapsed: false,
      items: ['ai-report/ai-report', 'ai-report/ai-report-decisions'],
    },
    {
      type: 'category',
      label: 'Database',
      collapsed: true,
      items: [
        'database/database',
        {
          type: 'category',
          label: 'AI 리포트용 세션 데이터 백필',
          items: [
            'database/timeline-backfill/session-pause-backfill',
            'database/timeline-backfill/session-segments-backfill',
          ],
        },
        'database/database-safety-guidelines',
      ],
    },
    'features',
    {
      type: 'category',
      label: 'Study Notes & Appendix',
      collapsed: true,
      items: [
        'overview-of-pomodoro-session-data-flow',
        'description',
        'questions',
        'javascript',
        'miscellaneous',
        'links',
      ],
    },
  ],
};

export default sidebars;
