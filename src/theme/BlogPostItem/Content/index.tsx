import React, {useContext} from 'react';
import OriginalContent from '@theme-original/BlogPostItem/Content';
import type {Props} from '@theme/BlogPostItem/Content';
import {ReadingPageContext} from '@site/src/components/reading/ReadingPageContext';
import ArticleReading from '@site/src/components/reading/ArticleReading';
export default function BlogPostContent(props: Props) {
  const outline = useContext(ReadingPageContext);
  return outline ? <ArticleReading outline={outline}><OriginalContent {...props}/></ArticleReading> : <OriginalContent {...props}/>;
}
