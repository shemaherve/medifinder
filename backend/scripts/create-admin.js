import 'dotenv/config'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in backend/.env before creating an administrator.')

const prisma = new PrismaClient()
const readline = createInterface({ input: stdin, output: stdout })

function hiddenInput(prompt) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
      reject(new Error('Run this command in an interactive terminal so the password can be entered safely.'))
      return
    }
    let value = ''
    stdout.write(prompt)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')

    const finish = (error) => {
      stdin.removeListener('data', onData)
      stdin.setRawMode(false)
      stdout.write('\n')
      if (error) reject(error)
      else resolve(value)
    }
    const onData = (key) => {
      if (key === '\u0003') return finish(new Error('Cancelled.'))
      if (key === '\r' || key === '\n') return finish()
      if (key === '\u007f' || key === '\b') {
        if (value.length) {
          value = value.slice(0, -1)
          stdout.write('\b \b')
        }
        return
      }
      if (key >= ' ' && key <= '~') {
        value += key
        stdout.write('*')
      }
    }
    stdin.on('data', onData)
  })
}

try {
  const name = (await readline.question('Administrator name: ')).trim()
  const email = (await readline.question('Administrator email: ')).trim().toLowerCase()
  const newPassword = await hiddenInput('Administrator password (12+ characters): ')
  if (newPassword.length < 12) throw new Error('Administrator password must be at least 12 characters.')
  const repeatedPassword = await hiddenInput('Confirm password: ')
  if (newPassword !== repeatedPassword) throw new Error('The passwords do not match.')

  const existingUser = await prisma.user.findUnique({ where: { email } })
  if (existingUser && existingUser.role !== 'ADMIN') {
    throw new Error('That email belongs to a non-administrator account. Use a different email.')
  }
  if (existingUser) {
    const overwrite = (await readline.question('An administrator exists for this email. Update its password? (y/N): ')).trim().toLowerCase()
    if (overwrite !== 'y') {
      console.info('No changes were made.')
      process.exitCode = 0
    } else {
      await prisma.user.update({ where: { email }, data: { name, passwordHash: await bcrypt.hash(newPassword, 12), isActive: true } })
      console.info('Administrator password updated.')
    }
  } else {
    await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(newPassword, 12), role: 'ADMIN' } })
    console.info('Administrator account is ready. Sign in through the MedFinder login page.')
  }
} finally {
  readline.close()
  await prisma.$disconnect()
}
