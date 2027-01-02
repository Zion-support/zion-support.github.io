import Head from 'next/head';
import React from 'react';

type SEOHeadProps = {
  children?: React.ReactNode;
};

const seoHead = ({ children }: SEOHeadProps) => {
  return (
    <Head>
      {children}
    </Head>
  );
};

export default seoHead;