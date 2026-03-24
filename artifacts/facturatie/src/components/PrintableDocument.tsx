import React from 'react';
import { Customer, LineItem } from '@/lib/mock-data';

interface DocumentProps {
  type: 'Offerte' | 'Bestelbon' | 'Factuur' | 'Werkorder' | 'Aankoopfactuur';
  number: string;
  date: string;
  dueDate?: string;
  customer: Customer | { name: string; vatNumber: string; address?: string; phone?: string; email?: string; };
  items?: LineItem[];
  amount?: number;
  vatAmount?: number;
  totalAmount?: number;
  technician?: string;
  performedWork?: string;
  comments?: string;
  photos?: string[];
  customerSignature?: string;
  technicianSignature?: string;
}

export const PrintableDocument = React.forwardRef<HTMLDivElement, DocumentProps>(
  ({ type, number, date, dueDate, customer, items, amount, vatAmount, totalAmount, technician, performedWork, comments, photos, customerSignature, technicianSignature }, ref) => {
    const total = type === 'Aankoopfactuur' ? (amount || 0) : (items?.reduce((sum, item) => sum + (item.quantity * item.price), 0) || 0);
    const vat = type === 'Aankoopfactuur' ? (vatAmount || 0) : total * 0.21;
    const grandTotal = type === 'Aankoopfactuur' ? (totalAmount || 0) : total + vat;

    return (
      <div ref={ref} className="bg-white p-12 max-w-[210mm] mx-auto min-h-[297mm] text-sm text-slate-900 shadow-none print:shadow-none relative">
        {/* Header */}
        <div className="flex justify-between items-start mb-16">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl font-black tracking-tight text-orange-600">Adzenti</span>
            </div>
            <div className="text-slate-600 space-y-1 font-medium">
              <p>Freelance administratie</p>
              <p>adzenti.tw@gmail.com</p>
              <p>GSM: +32 499 61 11 61</p>
              <p>BTW nummer: BE111.222.333</p>
            </div>
          </div>
          <div className="flex flex-col items-end text-right">
            <div className="mb-6 -mt-4">
              <img src="/logo.jpeg" alt="Logo" className="h-48 object-contain mix-blend-multiply" />
            </div>
            <h1 className="text-4xl font-display font-bold tracking-tighter text-slate-900 mb-2">{type}</h1>
            <p className="text-slate-500 font-medium">#{number}</p>
          </div>
        </div>

        {/* Client & Dates */}
        <div className="flex justify-between mb-12">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              {type === 'Aankoopfactuur' ? 'Van (Leverancier)' : 'Aan'}
            </h3>
            <p className="font-semibold text-lg text-black">{customer.name}</p>
            {customer.address && <p className="text-slate-600">{customer.address}</p>}
            {customer.vatNumber && <p className="text-slate-600">{customer.vatNumber}</p>}
            {(customer.phone || customer.email) && (
              <div className="pt-3 space-y-1 text-xs text-slate-500 border-t mt-3">
                {customer.phone && <p className="flex gap-2"><span className="font-semibold">Tel:</span> {customer.phone}</p>}
                {customer.email && <p className="flex gap-2"><span className="font-semibold">E-mail:</span> {customer.email}</p>}
              </div>
            )}
          </div>
          <div className="space-y-4 text-right">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Datum</h3>
              <p>{date}</p>
            </div>
            {dueDate && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {type === 'Offerte' ? 'Geldig tot' : type === 'Bestelbon' ? 'Leverdatum' : 'Vervaldatum'}
                </h3>
                <p>{dueDate}</p>
              </div>
            )}
          </div>
        </div>

        {/* Work Order Specific Fields */}
        {type === 'Werkorder' && (
          <div className="space-y-8 mb-12 border-t pt-8">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Technieker</h3>
                <p className="font-medium">{technician || "Niet gespecificeerd"}</p>
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Uitgevoerde Werken</h3>
              <div className="bg-slate-50 p-4 rounded min-h-[100px] whitespace-pre-wrap">
                {performedWork || "Geen werkomschrijving opgegeven."}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Opmerkingen voor Klant</h3>
              <div className="p-4 border border-slate-100 rounded italic text-slate-600 whitespace-pre-wrap">
                {comments || "Geen opmerkingen."}
              </div>
            </div>
            {photos && photos.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Foto's</h3>
                <div className="grid grid-cols-4 gap-2">
                  {photos.map((photo, idx) => (
                    <div key={idx} className="border border-slate-200 rounded overflow-hidden">
                      <img src={photo} alt={`Photo ${idx + 1}`} className="w-full h-32 object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {(customerSignature || technicianSignature) && (
              <div className="flex gap-12 mt-4">
                {customerSignature && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Handtekening Klant</h3>
                    <img src={customerSignature} alt="Customer Signature" className="w-48 border-b-2 border-slate-300 bg-white" />
                  </div>
                )}
                {technicianSignature && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Handtekening Technieker</h3>
                    <img src={technicianSignature} alt="Technician Signature" className="w-48 border-b-2 border-slate-300 bg-white" />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Line Items (Only if present and not a work order, or if we want items on work order too) */}
        {type !== 'Aankoopfactuur' && items && items.length > 0 && (
          <>
            <table className="w-full mb-8">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 font-semibold text-slate-900">Omschrijving</th>
                  <th className="text-right py-3 font-semibold text-slate-900 w-24">Aantal</th>
                  {type !== 'Werkorder' && (
                    <>
                      <th className="text-right py-3 font-semibold text-slate-900 w-32">Prijs</th>
                      <th className="text-right py-3 font-semibold text-slate-900 w-32">Totaal</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-4 text-slate-700">{item.description}</td>
                    <td className="py-4 text-right text-slate-700">{item.quantity}</td>
                    {type !== 'Werkorder' && (
                      <>
                        <td className="py-4 text-right text-slate-700">€ {item.price.toFixed(2)}</td>
                        <td className="py-4 text-right font-medium text-slate-900">
                          € {(item.quantity * item.price).toFixed(2)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {type !== 'Werkorder' && (
              <div className="flex justify-end border-t border-slate-200 pt-8">
                <div className="w-64 space-y-3">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotaal</span>
                    <span>€ {total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>BTW (21%)</span>
                    <span>€ {vat.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-slate-900 pt-3 border-t border-slate-200">
                    <span>Totaal</span>
                    <span>€ {grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {type === 'Aankoopfactuur' && (
          <div className="flex justify-end border-t border-slate-200 pt-8">
            <div className="w-64 space-y-3">
              <div className="flex justify-between text-slate-600">
                <span>Subtotaal</span>
                <span>€ {total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>BTW Bedrag</span>
                <span>€ {vat.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-slate-900 pt-3 border-t border-slate-200">
                <span>Totaal</span>
                <span>€ {grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}

        {type === 'Werkorder' && (
          <div className="mt-24 grid grid-cols-2 gap-24">
            <div className="border-t border-slate-300 pt-4">
              <p className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider">Handtekening Technieker</p>
              {technicianSignature ? (
                <img src={technicianSignature} alt="Handtekening Technieker" className="max-h-24 object-contain" />
              ) : (
                <div className="h-24"></div>
              )}
            </div>
            <div className="border-t border-slate-300 pt-4">
              <p className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider">Handtekening Klant</p>
              {customerSignature ? (
                <img src={customerSignature} alt="Handtekening Klant" className="max-h-24 object-contain" />
              ) : (
                <div className="h-24"></div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="fixed bottom-12 left-12 right-12 text-center text-slate-400 text-xs">
          <p>Adzenti - Freelance administratie | adzenti.tw@gmail.com | +32 499 61 11 61</p>
        </div>
      </div>
    );
  }
);
PrintableDocument.displayName = 'PrintableDocument';
