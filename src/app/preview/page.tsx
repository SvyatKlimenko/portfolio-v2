import type {Metadata} from 'next';
import Preview from './preview';

export const metadata: Metadata = {
 title: 'Editorial preview',
 robots: {index: false, follow: false, noarchive: true},
};

export default function PreviewPage() { return <Preview/>; }
