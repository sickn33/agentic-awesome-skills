const fs = require('fs');
const path = require('path');

const { findProjectRoot } = require('../lib/project-root');
const { listSkillIdsRecursive } = require('../lib/skill-utils');
const { resolveSafeRealPath } = require('../lib/symlink-safety');

const ROOT_DIR = findProjectRoot(__dirname);
const WEB_APP_PUBLIC = path.join(ROOT_DIR, 'apps', 'web-app', 'public');

function writePublicInfoApi(catalogFile, packageFile, destinationFile, publicRoot = path.dirname(path.dirname(destinationFile))) {
    const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
    const packageInfo = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
    if (!Array.isArray(catalog)) {
        throw new Error(`Expected the canonical skill catalog to be an array: ${catalogFile}`);
    }

    const skillCount = catalog.length;
    const formattedSkillCount = new Intl.NumberFormat('en-US').format(skillCount);
    const info = {
        name: 'Agentic Awesome Skills',
        short_name: 'AAS',
        description: 'Open-source ecosystem of reusable skills for AI agents, with local-first AAS Core.',
        website: 'https://aaskills.tech',
        github: 'https://github.com/sickn33/agentic-awesome-skills',
        x: '@AASkills_',
        x_url: 'https://x.com/AASkills_',
        version: packageInfo.version,
        stats: {
            skills: skillCount,
            skills_label: `${formattedSkillCount}+`,
        },
        features: [
            'AAS Core',
            'local MCP',
            'CLI',
            'skill catalog',
            'plugins',
            'Workbench',
        ],
    };

    const root = fs.realpathSync(publicRoot);
    const relative = path.relative(path.resolve(publicRoot), path.resolve(destinationFile));
    if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Info destination outside public root');
    let current = root;
    for (const part of relative.split(path.sep)) {
        current = path.join(current, part);
        try { if (fs.lstatSync(current).isSymbolicLink()) throw new Error('Info destination symlink'); }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    const bytes = Buffer.from(`${JSON.stringify(info, null, 2)}\n`);
    const existing = fs.lstatSync(destinationFile, { throwIfNoEntry: false });
    if (existing && !existing.isFile()) throw new Error(`Unsupported info destination: ${destinationFile}`);
    if (existing && bytes.equals(fs.readFileSync(destinationFile))) return;
    fs.mkdirSync(path.dirname(destinationFile), { recursive: true });
    fs.writeFileSync(destinationFile, bytes);
}

function copySkillMarkdownFiles(sourceSkills, destinationSkills) {
    sourceSkills = path.resolve(sourceSkills);
    destinationSkills = path.resolve(destinationSkills);
    if (fs.lstatSync(sourceSkills).isSymbolicLink()) throw new Error(`Skill source symlink: ${sourceSkills}`);
    const expectedFiles = new Map();
    const expectedDirectories = new Set([destinationSkills]);
    for (const skillId of listSkillIdsRecursive(sourceSkills)) {
        const source = path.join(sourceSkills, skillId, 'SKILL.md');
        const destination = path.join(destinationSkills, skillId, 'SKILL.md');
        expectedFiles.set(destination, source);
        for (let directory = path.dirname(destination); !expectedDirectories.has(directory); directory = path.dirname(directory)) {
            expectedDirectories.add(directory);
        }
    }

    const existingFiles = new Map();
    const stale = [];
    function inspect(candidate) {
        const stat = fs.lstatSync(candidate);
        if (stat.isSymbolicLink()) throw new Error(`Skill destination symlink: ${candidate}`);
        if (stat.isDirectory()) {
            for (const name of fs.readdirSync(candidate)) inspect(path.join(candidate, name));
            if (!expectedDirectories.has(candidate)) stale.push(candidate);
        } else if (stat.isFile()) {
            existingFiles.set(candidate, stat);
            if (!expectedFiles.has(candidate)) stale.push(candidate);
        } else {
            throw new Error(`Unsupported skill destination file type: ${candidate}`);
        }
    }

    const parent = fs.lstatSync(path.dirname(destinationSkills), { throwIfNoEntry: false });
    if (parent?.isSymbolicLink()) throw new Error(`Skill destination parent symlink: ${destinationSkills}`);
    const destinationRoot = fs.lstatSync(destinationSkills, { throwIfNoEntry: false });
    if (destinationRoot && !destinationRoot.isDirectory()) {
        throw new Error(`Skill destination must be a directory without symlinks: ${destinationSkills}`);
    }
    if (destinationRoot) inspect(destinationSkills);
    for (const candidate of stale) {
        if (existingFiles.has(candidate)) fs.unlinkSync(candidate);
        else fs.rmdirSync(candidate);
    }
    for (const [destination, source] of expectedFiles) {
        const sourceMode = fs.statSync(source).mode & 0o7777;
        const existing = existingFiles.get(destination);
        if (existing && (existing.mode & 0o7777) === sourceMode &&
            fs.readFileSync(source).equals(fs.readFileSync(destination))) continue;
        fs.mkdirSync(path.dirname(destination), { recursive: true });
        if (!existing) {
            fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
            if (process.platform !== 'win32') fs.chmodSync(destination, sourceMode);
            continue;
        }

        // Replace the directory entry rather than writing through a hard link.
        const staging = fs.mkdtempSync(path.join(path.dirname(destination), '.skill-copy-'));
        try {
            const stagedFile = path.join(staging, 'SKILL.md');
            fs.copyFileSync(source, stagedFile, fs.constants.COPYFILE_EXCL);
            if (process.platform !== 'win32') fs.chmodSync(stagedFile, sourceMode);
            fs.renameSync(stagedFile, destination);
        } finally {
            fs.rmSync(staging, { recursive: true, force: true });
        }
    }
}

// Kept for the security-copy test harness and local callers. Production web
// setup uses copySkillMarkdownFiles above, so it never publishes active files.
function copyFolderSync(from, to, rootDir = from) {
    if (!fs.existsSync(to)) fs.mkdirSync(to, { recursive: true });
    for (const element of fs.readdirSync(from)) {
        if (element.startsWith('.')) continue;
        const srcPath = path.join(from, element);
        const destPath = path.join(to, element);
        const stat = fs.lstatSync(srcPath);
        const realPath = stat.isSymbolicLink() ? resolveSafeRealPath(rootDir, srcPath) : srcPath;
        if (!realPath) {
            console.warn(`[app:setup] Skipping symlink outside skills root: ${srcPath}`);
            continue;
        }
        if (fs.statSync(realPath).isFile()) {
            fs.copyFileSync(realPath, destPath);
        } else if (fs.statSync(realPath).isDirectory()) {
            copyFolderSync(realPath, destPath, rootDir);
        }
    }
}

function copyIndexFiles(sourceIndex, destIndex, destBackupIndex, publicRoot = path.dirname(destIndex)) {
    copyIndexFile(sourceIndex, destIndex, publicRoot);
    copyIndexFile(sourceIndex, destBackupIndex, publicRoot);
}

function copyIndexFile(sourceIndex, destinationIndex, publicRoot = path.dirname(destinationIndex)) {
    const existing = fs.lstatSync(destinationIndex, { throwIfNoEntry: false });
    if (existing?.isSymbolicLink()) {
        throw new Error(`Refusing to copy index through symlink: ${destinationIndex}`);
    }

    const destinationParent = path.dirname(destinationIndex);
    const resolvedPublicRoot = fs.realpathSync(publicRoot);
    const resolvedDestinationParent = fs.realpathSync(destinationParent);
    const relativeParent = path.relative(resolvedPublicRoot, resolvedDestinationParent);
    if (relativeParent.startsWith('..') || path.isAbsolute(relativeParent)) {
        throw new Error(`Refusing to copy index outside web public directory: ${destinationIndex}`);
    }

    if (existing && !existing.isFile()) throw new Error(`Unsupported index destination: ${destinationIndex}`);
    if (existing && fs.readFileSync(sourceIndex).equals(fs.readFileSync(destinationIndex))) return;

    console.log(`Copying ${sourceIndex} -> ${destinationIndex}...`);
    fs.copyFileSync(sourceIndex, destinationIndex);
}

function main() {
    if (!fs.existsSync(WEB_APP_PUBLIC)) {
        fs.mkdirSync(WEB_APP_PUBLIC, { recursive: true });
    }

    const sourceIndex = path.join(ROOT_DIR, 'skills_index.json');
    const destIndex = path.join(WEB_APP_PUBLIC, 'skills.json');
    const destBackupIndex = path.join(WEB_APP_PUBLIC, 'skills.json.backup');
    copyIndexFiles(sourceIndex, destIndex, destBackupIndex, WEB_APP_PUBLIC);

    writePublicInfoApi(
        sourceIndex,
        path.join(ROOT_DIR, 'package.json'),
        path.join(WEB_APP_PUBLIC, 'api', 'info.json'),
    );

    const sourceSkills = path.join(ROOT_DIR, 'skills');
    const destSkills = path.join(WEB_APP_PUBLIC, 'skills');

    console.log(`Copying skill markdown files...`);

    copySkillMarkdownFiles(sourceSkills, destSkills);

    console.log('✅ Web app assets setup complete!');
}

if (require.main === module) {
    main();
}

module.exports = { copyFolderSync, copySkillMarkdownFiles, copyIndexFile, copyIndexFiles, writePublicInfoApi, main };
