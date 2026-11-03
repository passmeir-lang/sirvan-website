import assert from 'node:assert/strict'
import { posts } from '../content/blog'
import { practicalGuides } from '../content/articles/guides-practical'
import { validTarget } from '../server/comments'
import { articleSchema } from '../lib/schema'
assert.equal(practicalGuides.length,3)
assert.equal(new Set(posts.map(p=>p.slug)).size,posts.length)
for(const p of practicalGuides) {
  assert.equal(posts.filter(x=>x.slug===p.slug).length,1)
  assert.equal(p.publishDate,undefined)
  assert.equal(validTarget('blog:'+p.slug),true)
  assert.ok(p.sections.length>=4 && (p.faqs?.length??0)>=2)
  assert.ok((p.metaTitle?.length??0)<=60 && p.metaDescription.length<=160)
  for(const slug of p.relatedPosts??[]) assert.ok(posts.some(x=>x.slug===slug))
  const schema=articleSchema({title:p.title,description:p.metaDescription,slug:p.slug,datePublished:p.publishDate})
  assert.equal('datePublished' in schema,false)
  assert.equal('dateModified' in schema,false)
}
assert.ok(posts.find(p=>p.slug==='kharabi-khodro-dar-otoban')?.sections.flatMap(s=>s.paragraphs).every(t=>!t.includes('۷۰ متری')))
assert.ok(posts.find(p=>p.slug==='haml-khodro-automatic')?.sections.flatMap(s=>s.paragraphs).every(t=>!t.includes('فقط کفی را بپذیرید')))
console.log('PASS: 3 unique undated guides, links, comments, schema, safety copy')
