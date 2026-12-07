import { redis, reddit } from '@devvit/web/server';
import { postGenKey } from './keys';

export async function createPost(gen: number) {
  const post = await reddit.submitCustomPost({
    title: `Clutch #${gen + 1}: spot the cuckoo's fake`,
  });
  await redis.set(postGenKey(post.id), String(gen));

  try {
    const comment = await post.addComment({
      text: `Generation ${gen + 1} is open. What gave the fakes away today? Share your tells below.`,
    });
    await comment.distinguish(true);
  } catch {
    // Comment creation and pinning are best-effort; post creation must still succeed.
  }

  return post;
}
