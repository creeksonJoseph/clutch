import { reddit } from '@devvit/web/server';

export async function createPost(gen: number) {
  const post = await reddit.submitCustomPost({
    title: `Clutch #${gen + 1}: spot the cuckoo's fake`,
    entry: 'game',
  });
  return post;
}