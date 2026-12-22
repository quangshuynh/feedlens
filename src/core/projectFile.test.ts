import { describe, expect, it } from 'vitest';
import { InvalidDataError, normalizeProject } from './normalize';
import { createListedVideo, createProject, createVariation } from './project';
import { fromBase64, parseProjectFile, serializeProject, toBase64 } from './projectFile';
import type { Asset, Project } from './types';

function asset(id: string, bytes = [1, 2, 3]): Asset {
  return {
    id,
    name: `${id}.png`,
    mime: 'image/png',
    width: 1280,
    height: 720,
    data: new Uint8Array(bytes).buffer,
  };
}

function sampleProject(): Project {
  const thumbnail = {
    ref: 'asset:thumb' as const,
    fileName: 'thumb.png',
    mime: 'image/png',
    bytes: 3,
    width: 1280,
    height: 720,
  };
  return createProject({
    name: 'Lens video 🎬',
    doc: {
      variations: [createVariation([], { title: 'Tôi sửa ống kính <3', thumbnail })],
      competitors: {
        position: 1,
        videos: [createListedVideo({ title: 'Rival', thumbnail: 'asset:rival' })],
      },
    },
  });
}

const bytesOf = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)];

describe('project files', () => {
  it('survive a round trip with images', () => {
    const project = sampleProject();
    const file = serializeProject(project, [asset('thumb', [0, 127, 255]), asset('rival')]);
    const result = parseProjectFile(file);
    expect(result.project).toEqual(project);
    expect(result.missingImages).toBe(0);
    expect(bytesOf(result.assets.find((item) => item.id === 'thumb')!.data)).toEqual([0, 127, 255]);
  });

  it('leave out images the project does not use', () => {
    const file = serializeProject(sampleProject(), [asset('thumb'), asset('unrelated')]);
    expect(Object.keys((JSON.parse(file) as { assets: object }).assets)).toEqual(['thumb']);
  });

  it('import with a count of missing or unreadable images', () => {
    const file = JSON.parse(serializeProject(sampleProject(), [asset('thumb')])) as {
      assets: Record<string, { data: string }>;
    };
    file.assets.thumb!.data = '%%% not base64 %%%';
    const result = parseProjectFile(JSON.stringify(file));
    expect(result.assets).toEqual([]);
    expect(result.missingImages).toBe(2);
  });

  it.each([
    ['truncated JSON', '{"format":"feedlens-pro'],
    ['an empty file', ''],
    ['another kind of JSON', '{"name":"package"}'],
    ['a bare null', 'null'],
    ['a project with no document', '{"format":"feedlens-project","formatVersion":1,"project":{}}'],
  ])('reject %s with a readable message', (_, contents) => {
    expect(() => parseProjectFile(contents)).toThrow(InvalidDataError);
  });

  it('explain when a file comes from a newer version', () => {
    const file = JSON.parse(serializeProject(sampleProject(), [])) as { formatVersion: number };
    file.formatVersion = 99;
    expect(() => parseProjectFile(JSON.stringify(file))).toThrow(/newer version/);
  });

  it('encode large binary data without overflowing the stack', () => {
    const large = new Uint8Array(300_000).map((_, index) => index % 256);
    expect(bytesOf(fromBase64(toBase64(large.buffer)))).toEqual([...large]);
  });
});

describe('normalizeProject', () => {
  it('repairs damaged fields instead of rejecting the project', () => {
    const project = normalizeProject({
      schemaVersion: 1,
      id: '../../etc',
      name: '   ',
      doc: {
        channel: { name: 42, verified: 'yes', avatar: 'javascript:alert(1)' },
        stats: { durationSeconds: -5, views: Infinity, age: { value: 0, unit: 'fortnight' } },
        variations: [{ title: 7 }, { id: 'same', title: 'Two' }, { id: 'same', title: 'Three' }],
        competitors: {
          position: 50,
          videos: [{ sourceUrl: 'javascript:alert(1)', thumbnail: 'https://x.test/a.png' }],
        },
      },
      view: { surface: 'nowhere', desktopWidth: 5, activeVariationId: 'gone' },
    });

    expect(project.id).toMatch(/^[\w-]+$/);
    expect(project.name).toBe('Untitled project');
    expect(project.doc.channel).toMatchObject({ verified: false, avatar: null });
    expect(project.doc.stats).toMatchObject({
      durationSeconds: 0,
      age: { value: 1, unit: 'hour' },
    });
    expect(Number.isFinite(project.doc.stats.views)).toBe(true);
    expect(project.doc.variations.map((item) => item.title)).toEqual(['', 'Two', 'Three']);
    expect(new Set(project.doc.variations.map((item) => item.id)).size).toBe(3);
    expect(project.doc.competitors.position).toBe(1);
    expect(project.doc.competitors.videos[0]).not.toHaveProperty('sourceUrl');
    expect(project.doc.competitors.videos[0]?.thumbnail).toBeNull();
    expect(project.view).toMatchObject({ surface: 'home', desktopWidth: 800 });
    expect(project.view.activeVariationId).toBe(project.doc.variations[0]?.id);
  });

  it('links to nothing but YouTube, whatever a file says', () => {
    const videos = ['https://evil.example/login', 'https://youtu.be/dQw4w9WgXcQ?si=tracking'].map(
      (sourceUrl) => ({ sourceUrl }),
    );
    const project = normalizeProject({
      schemaVersion: 1,
      doc: { variations: [], competitors: { videos } },
    });
    const [stranger, video] = project.doc.competitors.videos;
    expect(stranger).not.toHaveProperty('sourceUrl');
    expect(video?.sourceUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  });

  it('never confuses a listed video with the one being tested', () => {
    const project = normalizeProject({
      schemaVersion: 1,
      doc: { variations: [], competitors: { videos: [{ id: 'own' }, { id: 'other' }] } },
    });
    const [first, second] = project.doc.competitors.videos;
    expect(first?.id).not.toBe('own');
    expect(second?.id).toBe('other');
  });

  it('gives an empty project one variation to edit', () => {
    const project = normalizeProject({ schemaVersion: 1, doc: { variations: [] } });
    expect(project.doc.variations).toHaveLength(1);
  });
});
