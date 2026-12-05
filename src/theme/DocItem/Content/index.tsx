import React from 'react';
import OriginalContent from '@theme-original/DocItem/Content';
import type {Props} from '@theme/DocItem/Content';
import ArticleReading from '@site/src/components/reading/ArticleReading';
export default function DocContent(props: Props) { return <ArticleReading><OriginalContent {...props}/></ArticleReading>; }
