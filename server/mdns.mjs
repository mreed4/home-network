import { createSocket } from 'node:dgram'

function readName(packet, start) {
  const labels = []
  let offset = start
  let end = null
  const visited = new Set()
  let length = 0
  while (offset < packet.length) {
    if (visited.has(offset)) return null
    visited.add(offset)
    const size = packet[offset]
    if ((size & 0xc0) === 0xc0) {
      if (offset + 1 >= packet.length) return null
      if (end === null) end = offset + 2
      offset = ((size & 0x3f) << 8) | packet[offset + 1]
      continue
    }
    if ((size & 0xc0) !== 0 || size > 63 || offset + size >= packet.length) return null
    offset++
    if (size === 0) return { name: labels.join('.'), end: end ?? offset }
    const label = packet.subarray(offset, offset + size).toString('utf8')
    if (/[\x00-\x20\x7f\ufffd.]/.test(label)) return null
    length += size + 1
    if (length > 253) return null
    labels.push(label)
    offset += size
  }
  return null
}

export function parseMdnsPtr(packet, address) {
  if (packet.length < 12 || (packet.readUInt16BE(2) & 0x8000) === 0) return null
  const questionCount = packet.readUInt16BE(4)
  const recordCount = packet.readUInt16BE(6) + packet.readUInt16BE(8) + packet.readUInt16BE(10)
  const expected = `${address.split('.').reverse().join('.')}.in-addr.arpa`
  let offset = 12
  for (let i = 0; i < questionCount; i++) {
    const name = readName(packet, offset)
    if (!name || name.end + 4 > packet.length) return null
    offset = name.end + 4
  }
  for (let i = 0; i < recordCount; i++) {
    const owner = readName(packet, offset)
    if (!owner || owner.end + 10 > packet.length) return null
    const type = packet.readUInt16BE(owner.end)
    const recordClass = packet.readUInt16BE(owner.end + 2) & 0x7fff
    const size = packet.readUInt16BE(owner.end + 8)
    const start = owner.end + 10
    if (start + size > packet.length) return null
    if (owner.name.toLowerCase() === expected && type === 12 && recordClass === 1) {
      const target = readName(packet, start)
      if (target && target.end === start + size && target.name) return target.name
    }
    offset = start + size
  }
  return null
}

export function resolveMdnsHostname(address, interfaceAddress, socketFactory = () => createSocket('udp4')) {
  const labels = `${address.split('.').reverse().join('.')}.in-addr.arpa`.split('.')
  const name = Buffer.concat([...labels.map((label) => Buffer.concat([Buffer.from([label.length]), Buffer.from(label)])), Buffer.from([0])])
  const question = Buffer.alloc(4)
  question.writeUInt16BE(12, 0)
  question.writeUInt16BE(0x8001, 2)
  const header = Buffer.alloc(12)
  header.writeUInt16BE(1, 4)
  const query = Buffer.concat([header, name, question])

  return new Promise((resolve, reject) => {
    const socket = socketFactory()
    let finished = false
    let bound = false
    const timeout = setTimeout(() => finish(null, null), 1000)
    function finish(error, result) {
      if (finished) return
      finished = true
      clearTimeout(timeout)
      if (bound) socket.close()
      if (error) reject(error)
      else resolve(result)
    }
    socket.on('error', (error) => finish(error, null))
    socket.on('message', (packet, remote) => {
      if (remote.address !== address) return
      const name = parseMdnsPtr(packet, address)
      if (name) finish(null, name)
    })
    try {
      socket.bind(0, interfaceAddress, () => {
        bound = true
        if (finished) {
          socket.close()
          return
        }
        try {
          socket.setMulticastInterface(interfaceAddress)
          socket.setMulticastTTL(255)
          socket.send(query, 5353, '224.0.0.251', (error) => {
            if (error) finish(error, null)
          })
        } catch (error) {
          finish(error, null)
        }
      })
    } catch (error) {
      finish(error, null)
    }
  })
}
