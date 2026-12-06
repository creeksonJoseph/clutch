import { redis, reddit } from '@devvit/web/server';
import { postGenKey } from './keys';

export async function createPost(gen: number) {
  const post = await reddit.submitCustomPost({
    title: `Clutch #${gen + 1}: spot the cuckoo's fake`,
  });
  await redis.set(postGenKey(post.id), String(gen));
  return post;
}
